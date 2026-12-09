from rest_framework import serializers


class UserOrganizationSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    role = serializers.CharField(read_only=True)


class MeSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    email = serializers.EmailField(allow_null=True, read_only=True)
    email_verified = serializers.BooleanField(read_only=True)
    phone_number = serializers.CharField(allow_null=True, read_only=True)
    full_name = serializers.CharField(read_only=True)
    sign_in_provider = serializers.CharField(read_only=True)
    organizations = UserOrganizationSerializer(many=True, read_only=True)
    needs_onboarding = serializers.BooleanField(read_only=True)


class MeUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(
        min_length=1,
        max_length=150,
        trim_whitespace=True,
        allow_blank=False,
    )
