from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsVerified
from apps.accounts.serializers import MeSerializer, MeUpdateSerializer
from apps.organizations.models import Membership, Organization


def _build_me_payload(user) -> dict:
    active_orgs = Organization.objects.for_user(user).order_by("created_at")
    memberships_by_org = {
        m.organization_id: m.role
        for m in Membership.objects.filter(user=user, organization__in=active_orgs)
    }
    organizations = [
        {
            "id": org.id,
            "name": org.name,
            "role": memberships_by_org.get(org.id, Membership.Role.RECRUITER),
        }
        for org in active_orgs
    ]
    return {
        "id": user.id,
        "email": user.email,
        "email_verified": user.email_verified,
        "phone_number": user.phone_number,
        "full_name": user.full_name,
        "sign_in_provider": getattr(user, "_sign_in_provider", ""),
        "organizations": organizations,
        "needs_onboarding": len(organizations) == 0,
    }


class MeView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsVerified()]

    @extend_schema(responses={200: MeSerializer})
    def get(self, request):
        serializer = MeSerializer(_build_me_payload(request.user))
        return Response(serializer.data)

    @extend_schema(request=MeUpdateSerializer, responses={200: MeSerializer})
    def patch(self, request):
        serializer = MeUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        request.user.full_name = serializer.validated_data["full_name"]
        request.user.save(update_fields=["full_name", "updated_at"])

        out = MeSerializer(_build_me_payload(request.user))
        return Response(out.data)
