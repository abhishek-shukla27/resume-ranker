import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

from apps.organizations.models import Membership, Organization

User = get_user_model()


@pytest.mark.django_db
def test_admin_user_pages_open_and_add_two_phone_only_users(client):
    superuser = User.objects.create_superuser(
        email="admin@example.com",
        password="admin-password-123",
    )
    client.force_login(superuser)

    changelist_url = reverse("admin:accounts_user_changelist")
    add_url = reverse("admin:accounts_user_add")

    assert client.get(changelist_url).status_code == 200
    assert client.get(add_url).status_code == 200

    for phone in ("+14155550201", "+14155550202"):
        response = client.post(
            add_url,
            data={
                "email": "",
                "phone_number": phone,
                "firebase_uid": "",
                "full_name": "Phone Candidate",
                "usable_password": "false",
                "password1": "",
                "password2": "",
            },
        )
        assert response.status_code == 302, response.content.decode()

    phone_users = User.objects.filter(phone_number__in=["+14155550201", "+14155550202"]).order_by(
        "phone_number"
    )
    assert phone_users.count() == 2
    assert all(u.email is None for u in phone_users)
    assert all(not u.has_usable_password() for u in phone_users)

    target = phone_users.first()
    edit_url = reverse("admin:accounts_user_change", args=[target.pk])
    assert client.get(edit_url).status_code == 200

    edit_response = client.post(
        edit_url,
        data={
            "email": "",
            "phone_number": target.phone_number,
            "firebase_uid": "",
            "full_name": "Updated Phone User",
            "is_active": "on",
            "date_joined_0": target.date_joined.strftime("%Y-%m-%d"),
            "date_joined_1": target.date_joined.strftime("%H:%M:%S"),
        },
    )
    assert edit_response.status_code == 302, edit_response.content.decode()
    target.refresh_from_db()
    assert target.full_name == "Updated Phone User"


@pytest.mark.django_db
def test_admin_organization_pages_with_inline_membership(client):
    superuser = User.objects.create_superuser(
        email="orgadmin@example.com",
        password="admin-password-123",
    )
    client.force_login(superuser)

    changelist_url = reverse("admin:organizations_organization_changelist")
    add_url = reverse("admin:organizations_organization_add")

    assert client.get(changelist_url).status_code == 200
    assert client.get(add_url).status_code == 200

    response = client.post(
        add_url,
        data={
            "name": "Admin Created Org",
            "is_active": "on",
            "memberships-TOTAL_FORMS": "1",
            "memberships-INITIAL_FORMS": "0",
            "memberships-MIN_NUM_FORMS": "0",
            "memberships-MAX_NUM_FORMS": "1000",
            "memberships-0-user": str(superuser.pk),
            "memberships-0-role": Membership.Role.OWNER,
        },
    )
    assert response.status_code == 302, response.content.decode()
    org = Organization.objects.get(name="Admin Created Org")
    assert Membership.objects.filter(
        organization=org,
        user=superuser,
        role=Membership.Role.OWNER,
    ).exists()
