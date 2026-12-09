from __future__ import annotations

from typing import Any

from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import Http404
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    MethodNotAllowed,
    NotAuthenticated,
    NotFound,
    ParseError,
    PermissionDenied,
    Throttled,
    ValidationError,
)
from rest_framework.response import Response


class InvalidTokenError(AuthenticationFailed):
    status_code = status.HTTP_401_UNAUTHORIZED
    default_detail = "Invalid or expired authentication token."
    default_code = "invalid_token"


class EmailNotVerifiedError(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "Verify your email to continue."
    default_code = "email_not_verified"


class AccountDisabledError(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "This account has been disabled."
    default_code = "account_disabled"


class AccountExistsError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = (
        "An account with this email already exists. Sign in with the method you used first."
    )
    default_code = "account_exists"


class AlreadyOnboardedError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "You already belong to an organization."
    default_code = "already_onboarded"


def _flatten_validation_fields(detail: Any) -> dict[str, list[str]]:
    if isinstance(detail, dict):
        fields: dict[str, list[str]] = {}
        for key, value in detail.items():
            if isinstance(value, list):
                fields[str(key)] = [str(item) for item in value]
            elif isinstance(value, dict):
                nested = _flatten_validation_fields(value)
                for sub_key, sub_val in nested.items():
                    fields[f"{key}.{sub_key}"] = sub_val
            else:
                fields[str(key)] = [str(value)]
        return fields
    if isinstance(detail, list):
        return {"non_field_errors": [str(item) for item in detail]}
    return {"non_field_errors": [str(detail)]}


def custom_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    from rest_framework.views import exception_handler

    if isinstance(exc, DjangoValidationError):
        if hasattr(exc, "message_dict"):
            exc = ValidationError(exc.message_dict)
        else:
            exc = ValidationError(exc.messages)

    response = exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, NotAuthenticated):
        code = "not_authenticated"
        message = "Authentication credentials were not provided."
        payload: dict[str, Any] = {"error": {"code": code, "message": message}}
    elif isinstance(exc, AuthenticationFailed):
        code = "invalid_token"
        message = "Invalid or expired authentication token."
        payload = {"error": {"code": code, "message": message}}
    elif isinstance(
        exc,
        (
            EmailNotVerifiedError,
            AccountDisabledError,
            AccountExistsError,
            AlreadyOnboardedError,
        ),
    ):
        payload = {
            "error": {
                "code": exc.default_code,
                "message": str(exc.detail),
            }
        }
    elif isinstance(exc, Throttled):
        payload = {
            "error": {
                "code": "rate_limited",
                "message": "Too many requests. Please try again later.",
            }
        }
    elif isinstance(exc, (Http404, NotFound)):
        payload = {
            "error": {
                "code": "not_found",
                "message": "Resource not found.",
            }
        }
    elif isinstance(exc, (ValidationError, ParseError)):
        fields = _flatten_validation_fields(response.data)
        payload = {
            "error": {
                "code": "validation_error",
                "message": "Please check the highlighted fields.",
                "fields": fields,
            }
        }
    elif isinstance(exc, PermissionDenied):
        payload = {
            "error": {
                "code": "permission_denied",
                "message": "You do not have permission to perform this action.",
            }
        }
    elif isinstance(exc, MethodNotAllowed):
        payload = {
            "error": {
                "code": "method_not_allowed",
                "message": "Method not allowed.",
            }
        }
    elif isinstance(exc, APIException):
        code = str(getattr(exc, "default_code", "error") or "error")
        payload = {
            "error": {
                "code": code,
                "message": "Request could not be completed.",
            }
        }
    else:
        payload = {
            "error": {
                "code": "error",
                "message": "Request could not be completed.",
            }
        }

    response.data = payload
    return response
