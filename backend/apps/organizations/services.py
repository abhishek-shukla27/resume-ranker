from django.core.exceptions import ValidationError
from django.db import transaction

from apps.accounts.models import User
from apps.organizations.models import Membership, Organization


@transaction.atomic
def create_organization(name: str, owner: User) -> Organization:
    cleaned_name = (name or "").strip()
    if not cleaned_name:
        raise ValidationError({"name": "Organization name cannot be blank."})
    if owner is None or not owner.is_active:
        raise ValidationError({"owner": "Organization owner must be an active user."})

    organization = Organization(name=cleaned_name)
    organization.full_clean()
    organization.save()

    Membership.objects.create(
        organization=organization,
        user=owner,
        role=Membership.Role.OWNER,
    )
    return organization
