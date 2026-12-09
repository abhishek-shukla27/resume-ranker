import logging

import redis
from django.conf import settings
from django.db import connections
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger(__name__)


class HealthCheckView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses={200: OpenApiTypes.OBJECT, 503: OpenApiTypes.OBJECT})
    def get(self, request):
        checks = {
            "database": "ok",
            "redis": "ok",
        }

        try:
            with connections["default"].cursor() as cursor:
                cursor.execute("SELECT 1")
        except Exception:
            logger.exception("Database health check failed")
            checks["database"] = "error"

        client = None
        try:
            client = redis.from_url(
                settings.REDIS_URL,
                socket_connect_timeout=2,
                socket_timeout=2,
            )
            client.ping()
        except Exception:
            logger.exception("Redis health check failed")
            checks["redis"] = "error"
        finally:
            if client is not None:
                try:
                    client.close()
                except Exception:
                    pass

        all_ok = all(value == "ok" for value in checks.values())
        http_status = status.HTTP_200_OK if all_ok else status.HTTP_503_SERVICE_UNAVAILABLE
        return Response(
            {
                "status": "ok" if all_ok else "error",
                "checks": checks,
            },
            status=http_status,
        )
