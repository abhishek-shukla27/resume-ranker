from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone

from apps.accounts.managers import (
    UserManager,
    normalize_optional_email,
    normalize_optional_text,
)
from apps.common.models import BaseModel

phone_e164_validator = RegexValidator(
    regex=r"^\+[1-9]\d{7,14}$",
    message="Phone number must be in E.164 format (e.g. +14155552671).",
)


class User(BaseModel, AbstractBaseUser, PermissionsMixin):
    email = models.EmailField(unique=True, null=True, blank=True)
    email_verified = models.BooleanField(default=False)
    phone_number = models.CharField(
        max_length=16,
        unique=True,
        null=True,
        blank=True,
        validators=[phone_e164_validator],
    )
    firebase_uid = models.CharField(max_length=128, unique=True, null=True, blank=True)
    full_name = models.CharField(max_length=150, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                Lower("email"),
                condition=models.Q(email__isnull=False),
                name="accounts_user_email_ci_unique",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(email__isnull=False)
                    | models.Q(phone_number__isnull=False)
                    | models.Q(firebase_uid__isnull=False)
                ),
                name="accounts_user_identifier_required",
            ),
        ]

    def normalize_identifiers(self) -> None:
        self.email = normalize_optional_email(self.email)
        self.phone_number = normalize_optional_text(self.phone_number)
        self.firebase_uid = normalize_optional_text(self.firebase_uid)

    def clean_fields(self, exclude=None) -> None:
        self.normalize_identifiers()
        if not self.password:
            self.set_unusable_password()
        super().clean_fields(exclude=exclude)

    def clean(self) -> None:
        # Intentionally do not call AbstractBaseUser.clean(): it calls normalize_username()
        # which coerces a missing email (None) to "" or alters case differently.
        self.normalize_identifiers()
        if not any([self.email, self.phone_number, self.firebase_uid]):
            raise ValidationError(
                "At least one of email, phone_number, or firebase_uid must be provided."
            )

    def save(self, *args, **kwargs) -> None:
        self.normalize_identifiers()
        if not self.password:
            self.set_unusable_password()
        super().save(*args, **kwargs)

    def get_username(self) -> str:
        return self.email or self.phone_number or self.firebase_uid or str(self.pk or "")

    def __str__(self) -> str:
        return self.email or self.phone_number or self.firebase_uid or str(self.pk)
