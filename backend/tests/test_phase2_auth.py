from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import connections
from django.urls import reverse
from firebase_admin import auth
from rest_framework.test import APIClient

from apps.organizations.models import Membership, Organization
from apps.organizations.services import create_organization

User = get_user_model()


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


def _claims(
    uid: str = "uid-1",
    *,
    email: str | None = "user@example.com",
    email_verified: bool = True,
    phone_number: str | None = None,
    name: str | None = "Test User",
    provider: str = "google.com",
):
    payload: dict = {
        "uid": uid,
        "sub": uid,
        "email_verified": email_verified,
        "firebase": {"sign_in_provider": provider},
    }
    if email is not None:
        payload["email"] = email
    if phone_number is not None:
        payload["phone_number"] = phone_number
    if name is not None:
        payload["name"] = name
    return payload


@pytest.mark.django_db
def test_missing_and_malformed_tokens_return_401(client):
    me_url = reverse("me")
    onboarding_url = reverse("onboarding-organization")

    resp = client.get(me_url)
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "not_authenticated"

    resp2 = client.post(onboarding_url, data={"name": "Acme"})
    assert resp2.status_code == 401
    assert resp2.json()["error"]["code"] == "not_authenticated"

    for header in ("Token abc", "Bearer", "Bearer a b", "Basic xyz"):
        bad = client.get(me_url, HTTP_AUTHORIZATION=header)
        assert bad.status_code == 401
        assert bad.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
@pytest.mark.parametrize(
    "exc",
    [
        auth.ExpiredIdTokenError("expired internal detail", cause=ValueError("exp")),
        auth.RevokedIdTokenError("revoked internal detail"),
        auth.InvalidIdTokenError("wrong project internal detail"),
        ValueError("malformed jwt detail"),
    ],
)
def test_expired_revoked_and_invalid_tokens_return_401_without_details(client, exc):
    with patch("apps.accounts.authentication.auth.verify_id_token", side_effect=exc):
        resp = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer secret-raw-token")

    assert resp.status_code == 401
    body = resp.json()
    assert body["error"]["code"] == "invalid_token"
    assert "internal detail" not in resp.content.decode()
    assert "secret-raw-token" not in resp.content.decode()


@pytest.mark.django_db
def test_valid_token_creates_user_once_and_reuses_without_overwriting_name(client, caplog):
    caplog.set_level(logging.INFO)
    claims = _claims(uid="google-uid-1", email="Alice@Example.COM", name="Alice Google")

    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=claims):
        r1 = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer raw-token-123")
        assert r1.status_code == 200
        assert r1.json()["email"] == "alice@example.com"
        assert r1.json()["full_name"] == "Alice Google"

        user = User.objects.get(firebase_uid="google-uid-1")
        assert not user.has_usable_password()
        user.full_name = "Alice Custom Name"
        user.save()

        r2 = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer raw-token-123")
        assert r2.status_code == 200
        assert r2.json()["full_name"] == "Alice Custom Name"

    assert User.objects.filter(firebase_uid="google-uid-1").count() == 1
    assert "raw-token-123" not in caplog.text
    assert "alice@example.com" not in caplog.text.lower()


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("provider", "email", "phone", "expected_email"),
    [
        ("google.com", "g@example.com", None, "g@example.com"),
        ("microsoft.com", "M@Example.COM", None, "m@example.com"),
        ("phone", None, "+919876543210", None),
        ("password", "p@example.com", None, "p@example.com"),
    ],
)
def test_all_four_providers_create_expected_user(client, provider, email, phone, expected_email):
    claims = _claims(
        uid=f"uid-{provider}",
        email=email,
        email_verified=(provider != "password"),
        phone_number=phone,
        name="" if provider == "phone" else "Provider User",
        provider=provider,
    )
    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=claims):
        resp = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")

    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == expected_email
    assert data["phone_number"] == phone
    assert data["sign_in_provider"] == provider
    assert User.objects.get(firebase_uid=f"uid-{provider}").email == expected_email


@pytest.mark.django_db
def test_verified_email_links_existing_user_without_uid_and_unverified_does_not(client):
    existing = User.objects.create_user(email="linkme@example.com", full_name="Original")
    assert existing.firebase_uid is None

    unverified_claims = _claims(
        uid="new-uid-1",
        email="LinkMe@Example.com",
        email_verified=False,
        provider="password",
    )
    with patch(
        "apps.accounts.authentication.auth.verify_id_token",
        return_value=unverified_claims,
    ):
        resp = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "account_exists"
    existing.refresh_from_db()
    assert existing.firebase_uid is None

    verified_claims = _claims(
        uid="new-uid-1",
        email="LinkMe@Example.com",
        email_verified=True,
        provider="google.com",
    )
    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=verified_claims):
        resp2 = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
    assert resp2.status_code == 200
    existing.refresh_from_db()
    assert existing.firebase_uid == "new-uid-1"
    assert existing.email_verified is True
    assert existing.full_name == "Original"


@pytest.mark.django_db
def test_email_or_phone_owned_by_another_uid_returns_409_account_exists(client):
    owner = User.objects.create_user(
        email="taken@example.com",
        phone_number="+919876543211",
        firebase_uid="existing-uid",
    )

    with patch(
        "apps.accounts.authentication.auth.verify_id_token",
        return_value=_claims(uid="attacker-uid", email="TAKEN@example.com", email_verified=True),
    ):
        r_email = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
    assert r_email.status_code == 409
    assert r_email.json()["error"]["code"] == "account_exists"

    with patch(
        "apps.accounts.authentication.auth.verify_id_token",
        return_value=_claims(
            uid="attacker-uid-2",
            email=None,
            phone_number="+919876543211",
            provider="phone",
        ),
    ):
        r_phone = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
    assert r_phone.status_code == 409
    assert r_phone.json()["error"]["code"] == "account_exists"

    owner.refresh_from_db()
    assert owner.firebase_uid == "existing-uid"
    assert User.objects.count() == 1


@pytest.mark.django_db
def test_inactive_user_gets_403_account_disabled(client):
    User.objects.create_user(
        email="disabled@example.com",
        firebase_uid="disabled-uid",
        is_active=False,
    )
    with patch(
        "apps.accounts.authentication.auth.verify_id_token",
        return_value=_claims(uid="disabled-uid", email="disabled@example.com"),
    ):
        resp = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")

    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "account_disabled"


@pytest.mark.django_db
def test_unverified_password_user_blocked_except_get_me(client):
    unverified_pw = _claims(
        uid="pw-unverified",
        email="pw@example.com",
        email_verified=False,
        provider="password",
    )
    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=unverified_pw):
        r_get = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
        assert r_get.status_code == 200
        assert r_get.json()["email_verified"] is False

        r_patch = client.patch(
            reverse("me"),
            data={"full_name": "New Name"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_patch.status_code == 403
        assert r_patch.json()["error"]["code"] == "email_not_verified"

        r_onboard = client.post(
            reverse("onboarding-organization"),
            data={"name": "Acme"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_onboard.status_code == 403
        assert r_onboard.json()["error"]["code"] == "email_not_verified"

    for provider in ("google.com", "microsoft.com", "phone"):
        claims = _claims(
            uid=f"ok-{provider}",
            email=None if provider == "phone" else f"{provider}@example.com",
            email_verified=False,
            phone_number="+919800000001" if provider == "phone" else None,
            provider=provider,
        )
        with patch("apps.accounts.authentication.auth.verify_id_token", return_value=claims):
            r = client.patch(
                reverse("me"),
                data={"full_name": "Verified By Provider"},
                content_type="application/json",
                HTTP_AUTHORIZATION="Bearer token",
            )
            assert r.status_code == 200


@pytest.mark.django_db
def test_me_and_onboarding_flow_and_isolation(client):
    other_user = User.objects.create_user(email="other@example.com")
    create_organization("Secret Other Org", other_user)

    claims = _claims(uid="onboard-uid", email="recruiter@example.com", name="")
    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=claims):
        r_before = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
        assert r_before.status_code == 200
        assert r_before.json()["needs_onboarding"] is True
        assert r_before.json()["organizations"] == []

        # Blank org name rejected
        r_blank_org = client.post(
            reverse("onboarding-organization"),
            data={"name": "   ", "full_name": "Priya Sharma"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_blank_org.status_code == 400
        assert r_blank_org.json()["error"]["code"] == "validation_error"

        # Missing full_name rejected when user has none
        r_missing_name = client.post(
            reverse("onboarding-organization"),
            data={"name": "Acme Hiring"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_missing_name.status_code == 400
        assert r_missing_name.json()["error"]["code"] == "validation_error"
        assert "full_name" in r_missing_name.json()["error"]["fields"]

        # Valid onboarding
        r_ok = client.post(
            reverse("onboarding-organization"),
            data={"name": "  Acme Hiring  ", "full_name": "  Priya Sharma  "},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_ok.status_code == 201
        org_data = r_ok.json()
        assert org_data["name"] == "Acme Hiring"
        assert org_data["role"] == Membership.Role.OWNER

        # Second onboarding attempt returns 409 already_onboarded
        r_second = client.post(
            reverse("onboarding-organization"),
            data={"name": "Second Org"},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_second.status_code == 409
        assert r_second.json()["error"]["code"] == "already_onboarded"

        # GET /me/ reflects new org and excludes other user's org
        r_after = client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")
        assert r_after.status_code == 200
        after_json = r_after.json()
        assert after_json["needs_onboarding"] is False
        assert after_json["full_name"] == "Priya Sharma"
        assert len(after_json["organizations"]) == 1
        assert after_json["organizations"][0]["name"] == "Acme Hiring"
        assert Organization.objects.count() == 2


@pytest.mark.django_db
def test_patch_me_updates_only_full_name_and_validates_bounds(client):
    claims = _claims(uid="patch-uid", email="patch@example.com", name="Initial")
    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=claims):
        client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer token")

        r_blank = client.patch(
            reverse("me"),
            data={"full_name": "   "},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_blank.status_code == 400
        assert r_blank.json()["error"]["code"] == "validation_error"

        r_long = client.patch(
            reverse("me"),
            data={"full_name": "A" * 151},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_long.status_code == 400
        assert r_long.json()["error"]["code"] == "validation_error"

        r_ok = client.patch(
            reverse("me"),
            data={"full_name": "  Updated Name  ", "email": "hacked@example.com", "is_staff": True},
            content_type="application/json",
            HTTP_AUTHORIZATION="Bearer token",
        )
        assert r_ok.status_code == 200
        assert r_ok.json()["full_name"] == "Updated Name"
        assert r_ok.json()["email"] == "patch@example.com"

    user = User.objects.get(firebase_uid="patch-uid")
    assert user.is_staff is False
    assert user.email == "patch@example.com"


@pytest.mark.django_db
def test_throttle_returns_429_rate_limited(client):
    url = reverse("health")
    with (
        patch.dict(
            "rest_framework.throttling.AnonRateThrottle.THROTTLE_RATES",
            {"anon": "1/min"},
        ),
        patch("apps.common.views.redis.from_url") as mock_redis,
    ):
        mock_redis.return_value.ping.return_value = True
        r1 = client.get(url)
        r2 = client.get(url)

    assert r1.status_code == 200
    assert r2.status_code == 429
    assert r2.json()["error"]["code"] == "rate_limited"


@pytest.mark.django_db(transaction=True)
def test_concurrent_first_requests_for_same_uid_create_one_user():
    claims = _claims(uid="race-uid-1", email="race@example.com", name="Race User")

    def call_me():
        api_client = APIClient()
        try:
            return api_client.get(reverse("me"), HTTP_AUTHORIZATION="Bearer race-token")
        finally:
            connections.close_all()

    with patch("apps.accounts.authentication.auth.verify_id_token", return_value=claims):
        with ThreadPoolExecutor(max_workers=2) as pool:
            f1 = pool.submit(call_me)
            f2 = pool.submit(call_me)
            r1 = f1.result()
            r2 = f2.result()

    assert r1.status_code == 200
    assert r2.status_code == 200
    assert User.objects.filter(firebase_uid="race-uid-1").count() == 1
