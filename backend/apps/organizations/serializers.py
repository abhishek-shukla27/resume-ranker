from rest_framework import serializers


class OrganizationOnboardingSerializer(serializers.Serializer):
    name = serializers.CharField(
        min_length=1,
        max_length=150,
        trim_whitespace=True,
        allow_blank=False,
    )
    full_name = serializers.CharField(
        max_length=150,
        trim_whitespace=True,
        required=False,
        allow_blank=True,
    )


class OrganizationOnboardingResponseSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    role = serializers.CharField(read_only=True)
