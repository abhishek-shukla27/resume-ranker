from rest_framework.permissions import BasePermission

from apps.common.exceptions import EmailNotVerifiedError


class IsVerified(BasePermission):
    def has_permission(self, request, view) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False

        provider = getattr(user, "_sign_in_provider", "")
        if provider == "password" and not user.email_verified:
            raise EmailNotVerifiedError()

        return True
