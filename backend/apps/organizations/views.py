from django.contrib.auth import get_user_model
from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.common.exceptions import AlreadyOnboardedError
from apps.organizations.models import Membership, Organization
from apps.organizations.serializers import (
    OrganizationOnboardingResponseSerializer,
    OrganizationOnboardingSerializer,
)
from apps.organizations.services import create_organization

User = get_user_model()


class OnboardingRateThrottle(UserRateThrottle):
    scope = "onboarding"


class OrganizationOnboardingView(APIView):
    throttle_classes = [OnboardingRateThrottle]

    @extend_schema(
        request=OrganizationOnboardingSerializer,
        responses={201: OrganizationOnboardingResponseSerializer},
    )
    def post(self, request):
        serializer = OrganizationOnboardingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            user = User.objects.select_for_update().get(pk=request.user.pk)
            if Organization.objects.for_user(user).exists():
                raise AlreadyOnboardedError()

            provided_full_name = (serializer.validated_data.get("full_name") or "").strip()
            if not user.full_name.strip():
                if not provided_full_name:
                    raise ValidationError({"full_name": ["Please enter your full name."]})
                user.full_name = provided_full_name
                user.save(update_fields=["full_name", "updated_at"])
            elif provided_full_name:
                user.full_name = provided_full_name
                user.save(update_fields=["full_name", "updated_at"])

            organization = create_organization(serializer.validated_data["name"], user)

        out = OrganizationOnboardingResponseSerializer(
            {
                "id": organization.id,
                "name": organization.name,
                "role": Membership.Role.OWNER,
            }
        )
        return Response(out.data, status=status.HTTP_201_CREATED)
