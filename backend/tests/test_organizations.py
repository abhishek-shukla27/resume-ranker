import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.organizations.models import Membership, Organization
from apps.organizations.services import create_organization

User = get_user_model()


@pytest.mark.django_db
def test_create_organization_makes_creator_owner_and_rejects_blank_name():
    owner = User.objects.create_user(email="owner@example.com", password="pw")
    org = create_organization("  Acme Hiring  ", owner)

    assert org.name == "Acme Hiring"
    membership = Membership.objects.get(organization=org, user=owner)
    assert membership.role == Membership.Role.OWNER

    with pytest.raises(ValidationError):
        create_organization("   ", owner)

    assert Organization.objects.count() == 1
    assert Membership.objects.count() == 1


@pytest.mark.django_db
def test_organization_for_user_visibility():
    alice = User.objects.create_user(email="alice@example.com")
    bob = User.objects.create_user(email="bob@example.com")
    inactive_user = User.objects.create_user(email="inactive@example.com", is_active=False)

    alice_org = create_organization("Alice Org", alice)
    bob_org = create_organization("Bob Org", bob)
    inactive_org = create_organization("Archived Org", alice)
    inactive_org.is_active = False
    inactive_org.save()

    Membership.objects.create(
        organization=alice_org,
        user=inactive_user,
        role=Membership.Role.RECRUITER,
    )

    assert list(Organization.objects.for_user(alice)) == [alice_org]
    assert list(Organization.objects.for_user(bob)) == [bob_org]
    assert list(Organization.objects.for_user(AnonymousUser())) == []
    assert list(Organization.objects.for_user(inactive_user)) == []


@pytest.mark.django_db
def test_duplicate_membership_and_unknown_role_rejected():
    owner = User.objects.create_user(email="owner@example.com")
    recruiter = User.objects.create_user(email="recruiter@example.com")
    org = create_organization("Org One", owner)

    Membership.objects.create(
        organization=org,
        user=recruiter,
        role=Membership.Role.RECRUITER,
    )

    with pytest.raises(IntegrityError), transaction.atomic():
        Membership.objects.create(
            organization=org,
            user=recruiter,
            role=Membership.Role.OWNER,
        )

    with pytest.raises(IntegrityError), transaction.atomic():
        Membership.objects.create(
            organization=org,
            user=User.objects.create_user(email="other@example.com"),
            role="admin",
        )
