from __future__ import annotations

from django.contrib.auth.base_user import BaseUserManager


def normalize_optional_email(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower()
    return cleaned or None


def normalize_optional_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


class UserManager(BaseUserManager):
    use_in_migrations = True

    @classmethod
    def normalize_email(cls, email: str | None) -> str:
        return (email or "").strip().lower()

    def get_by_natural_key(self, username: str | None):
        cleaned = (username or "").strip()
        if not cleaned:
            raise self.model.DoesNotExist("User matching query does not exist.")
        return self.get(email__iexact=cleaned)

    def create_user(
        self,
        email: str | None = None,
        password: str | None = None,
        **extra_fields,
    ):
        clean_email = normalize_optional_email(email)
        clean_phone = normalize_optional_text(extra_fields.pop("phone_number", None))
        clean_firebase_uid = normalize_optional_text(extra_fields.pop("firebase_uid", None))

        if not any([clean_email, clean_phone, clean_firebase_uid]):
            raise ValueError(
                "A user must have at least one of email, phone_number, or firebase_uid."
            )

        user = self.model(
            email=clean_email,
            phone_number=clean_phone,
            firebase_uid=clean_firebase_uid,
            **extra_fields,
        )
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(
        self,
        email: str | None = None,
        password: str | None = None,
        **extra_fields,
    ):
        clean_email = normalize_optional_email(email)
        if not clean_email:
            raise ValueError("Superusers must have an email address.")
        if not password:
            raise ValueError("Superusers must have a password.")

        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email=clean_email, password=password, **extra_fields)
