import pytest
from django.contrib.auth import authenticate, get_user_model
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

User = get_user_model()


@pytest.mark.django_db
def test_email_trimmed_and_lowercased_and_firebase_user_has_unusable_password():
    user = User.objects.create_user(
        email="  Alice.Smith@Example.COM  ",
        firebase_uid="firebase-uid-1",
    )
    assert user.email == "alice.smith@example.com"
    assert not user.has_usable_password()
    assert str(user) == "alice.smith@example.com"
    assert user.get_username() == "alice.smith@example.com"


@pytest.mark.django_db
def test_multiple_phone_only_users_and_full_clean_keeps_missing_email_empty():
    user_one = User(phone_number=" +14155550101 ", email="")
    user_one.full_clean()
    assert user_one.email is None
    assert user_one.phone_number == "+14155550101"
    user_one.set_unusable_password()
    user_one.save()

    user_two = User(phone_number="+14155550102")
    user_two.full_clean()
    assert user_two.email is None
    user_two.set_unusable_password()
    user_two.save()

    assert User.objects.count() == 2
    assert user_one.get_username() == "+14155550101"
    assert str(user_one) == "+14155550101"


@pytest.mark.django_db
def test_firebase_only_user_valid_and_no_identifier_rejected():
    firebase_user = User.objects.create_user(firebase_uid="  uid-only-123  ")
    assert firebase_user.firebase_uid == "uid-only-123"
    assert firebase_user.email is None
    assert firebase_user.phone_number is None
    assert not firebase_user.has_usable_password()
    assert firebase_user.get_username() == "uid-only-123"
    assert str(firebase_user) == "uid-only-123"

    with pytest.raises(ValueError):
        User.objects.create_user()

    with pytest.raises(ValueError):
        User.objects.create_user(email="   ", phone_number="  ", firebase_uid="")

    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.create(email=None, phone_number=None, firebase_uid=None)


@pytest.mark.django_db
def test_duplicate_identifiers_rejected():
    User.objects.create_user(
        email="dup@example.com",
        phone_number="+14155550199",
        firebase_uid="dup-uid",
    )

    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.create_user(email="DUP@Example.com")

    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.create_user(phone_number="+14155550199")

    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.create_user(firebase_uid="dup-uid")


@pytest.mark.django_db
@pytest.mark.parametrize(
    "bad_phone",
    [
        "14155550101",
        "+0123456789",
        "+12345",
        "+1234567890123456",
        "+1-415-555-0101",
        "not-a-phone",
    ],
)
def test_invalid_phone_number_rejected(bad_phone):
    user = User(phone_number=bad_phone)
    with pytest.raises(ValidationError):
        user.full_clean()


@pytest.mark.django_db
def test_superuser_requires_password_and_authenticates_case_insensitively():
    with pytest.raises(ValueError):
        User.objects.create_superuser(email="admin@example.com", password=None)

    with pytest.raises(ValueError):
        User.objects.create_superuser(email="admin@example.com", password="")

    with pytest.raises(ValueError):
        User.objects.create_superuser(email=None, password="strong-password-123")

    admin = User.objects.create_superuser(
        email="Admin@Example.com",
        password="strong-password-123",
    )
    assert admin.email == "admin@example.com"
    assert admin.is_staff is True
    assert admin.is_superuser is True

    logged_in = authenticate(username="ADMIN@EXAMPLE.COM", password="strong-password-123")
    assert logged_in == admin
