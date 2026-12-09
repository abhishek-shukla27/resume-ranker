from __future__ import annotations

import logging
import os
import threading
from typing import Any

import firebase_admin
from django.conf import settings
from django.db import IntegrityError, transaction
from drf_spectacular.extensions import OpenApiAuthenticationExtension
from firebase_admin import auth
from firebase_admin import exceptions as firebase_exceptions
from google.auth.credentials import AnonymousCredentials
from rest_framework.authentication import BaseAuthentication, get_authorization_header

from apps.accounts.managers import normalize_optional_email, normalize_optional_text
from apps.accounts.models import User
from apps.common.exceptions import (
    AccountDisabledError,
    AccountExistsError,
    InvalidTokenError,
)

logger = logging.getLogger(__name__)

_app_init_lock = threading.Lock()


def _ensure_firebase_app() -> firebase_admin.App:
    emulator_host = getattr(settings, "FIREBASE_AUTH_EMULATOR_HOST", "")
    if emulator_host:
        os.environ.setdefault("FIREBASE_AUTH_EMULATOR_HOST", emulator_host)

    try:
        return firebase_admin.get_app()
    except ValueError:
        with _app_init_lock:
            try:
                return firebase_admin.get_app()
            except ValueError:
                project_id = getattr(settings, "FIREBASE_PROJECT_ID", "")
                options = {"projectId": project_id} if project_id else None
                # In the Auth emulator or when GOOGLE_APPLICATION_CREDENTIALS is set,
                # default credential handling works; otherwise AnonymousCredentials avoids
                # DefaultCredentialsError while verify_id_token fetches Google public certs.
                if os.environ.get("FIREBASE_AUTH_EMULATOR_HOST") or os.environ.get(
                    "GOOGLE_APPLICATION_CREDENTIALS"
                ):
                    return firebase_admin.initialize_app(options=options)
                return firebase_admin.initialize_app(
                    credential=AnonymousCredentials(),
                    options=options,
                )


def _resolve_user_in_tx(
    *,
    uid: str,
    email: str | None,
    email_verified: bool,
    phone_number: str | None,
    full_name: str,
) -> User:
    user = User.objects.select_for_update().filter(firebase_uid=uid).first()
    if user is not None:
        if not user.is_active:
            raise AccountDisabledError()

        updated_fields: list[str] = []
        if user.email_verified != email_verified:
            user.email_verified = email_verified
            updated_fields.append("email_verified")

        if (
            phone_number
            and phone_number != user.phone_number
            and not User.objects.filter(phone_number=phone_number).exclude(pk=user.pk).exists()
        ):
            user.phone_number = phone_number
            updated_fields.append("phone_number")

        if not user.full_name and full_name:
            user.full_name = full_name
            updated_fields.append("full_name")

        if updated_fields:
            user.save(update_fields=[*updated_fields, "updated_at"])
        return user

    if email:
        existing_by_email = User.objects.select_for_update().filter(email__iexact=email).first()
        if existing_by_email is not None:
            if existing_by_email.firebase_uid or not email_verified:
                raise AccountExistsError()
            if not existing_by_email.is_active:
                raise AccountDisabledError()
            if (
                phone_number
                and User.objects.filter(phone_number=phone_number)
                .exclude(pk=existing_by_email.pk)
                .exists()
            ):
                raise AccountExistsError()

            existing_by_email.firebase_uid = uid
            existing_by_email.email_verified = True
            if phone_number and not existing_by_email.phone_number:
                existing_by_email.phone_number = phone_number
            if not existing_by_email.full_name and full_name:
                existing_by_email.full_name = full_name
            existing_by_email.save()
            return existing_by_email

    if phone_number and User.objects.filter(phone_number=phone_number).exists():
        raise AccountExistsError()

    return User.objects.create_user(
        email=email,
        phone_number=phone_number,
        firebase_uid=uid,
        email_verified=email_verified,
        full_name=full_name,
    )


def _get_or_create_user(claims: dict[str, Any]) -> tuple[User, str]:
    uid = normalize_optional_text(claims.get("uid") or claims.get("sub"))
    if not uid or len(uid) > 128:
        logger.warning("Firebase token rejected: invalid uid claim")
        raise InvalidTokenError()

    email = normalize_optional_email(claims.get("email"))
    email_verified = bool(claims.get("email_verified", False))
    phone_number = normalize_optional_text(claims.get("phone_number"))
    raw_name = claims.get("name")
    full_name = raw_name.strip()[:150] if isinstance(raw_name, str) else ""
    firebase_claim = claims.get("firebase")
    sign_in_provider = (
        str(firebase_claim.get("sign_in_provider") or "")
        if isinstance(firebase_claim, dict)
        else ""
    )

    for attempt in range(2):
        try:
            with transaction.atomic():
                user = _resolve_user_in_tx(
                    uid=uid,
                    email=email,
                    email_verified=email_verified,
                    phone_number=phone_number,
                    full_name=full_name,
                )
            break
        except IntegrityError:
            if attempt == 1:
                raise AccountExistsError() from None

    user._sign_in_provider = sign_in_provider  # type: ignore[attr-defined]
    return user, sign_in_provider


class FirebaseAuthentication(BaseAuthentication):
    def authenticate_header(self, request) -> str:
        return 'Bearer realm="api"'

    def authenticate(self, request):
        auth_bytes = get_authorization_header(request)
        if not auth_bytes:
            return None

        try:
            auth_header = auth_bytes.decode("utf-8")
        except UnicodeDecodeError:
            logger.warning("Malformed Authorization header: invalid utf-8")
            raise InvalidTokenError() from None

        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1]:
            logger.warning("Malformed Authorization header")
            raise InvalidTokenError()

        token = parts[1]
        _ensure_firebase_app()

        try:
            claims = auth.verify_id_token(token, clock_skew_seconds=10)
        except auth.ExpiredIdTokenError:
            logger.warning("Firebase token rejected: expired")
            raise InvalidTokenError() from None
        except auth.RevokedIdTokenError:
            logger.warning("Firebase token rejected: revoked")
            raise InvalidTokenError() from None
        except auth.CertificateFetchError:
            logger.error("Firebase token verification failed: certificate fetch error")
            raise InvalidTokenError() from None
        except (auth.InvalidIdTokenError, ValueError, firebase_exceptions.FirebaseError) as exc:
            logger.warning("Firebase token rejected: %s", type(exc).__name__)
            raise InvalidTokenError() from None

        if not isinstance(claims, dict):
            logger.warning("Firebase token rejected: claims payload is not a dict")
            raise InvalidTokenError()

        user, _ = _get_or_create_user(claims)
        return (user, None)


class FirebaseAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = "apps.accounts.authentication.FirebaseAuthentication"
    name = "FirebaseBearerAuth"

    def get_security_definition(self, auto_schema):
        return {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
