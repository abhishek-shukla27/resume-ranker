from django.contrib import admin
from django.urls import path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.accounts.views import MeView
from apps.common.views import HealthCheckView
from apps.organizations.views import OrganizationOnboardingView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", HealthCheckView.as_view(), name="health"),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/v1/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="docs",
    ),
    path("api/v1/me/", MeView.as_view(), name="me"),
    path(
        "api/v1/onboarding/organization/",
        OrganizationOnboardingView.as_view(),
        name="onboarding-organization",
    ),
]
