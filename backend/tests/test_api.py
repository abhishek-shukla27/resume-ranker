from unittest.mock import MagicMock, patch

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

User = get_user_model()


@pytest.mark.django_db
def test_health_returns_200_when_db_and_redis_are_ok(client):
    mock_redis = MagicMock()
    mock_redis.ping.return_value = True

    with patch("apps.common.views.redis.from_url", return_value=mock_redis):
        response = client.get(reverse("health"))

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "checks": {"database": "ok", "redis": "ok"},
    }
    mock_redis.ping.assert_called_once()
    mock_redis.close.assert_called_once()


@pytest.mark.django_db
def test_health_returns_503_on_redis_failure_and_leaks_no_details(client):
    with patch(
        "apps.common.views.redis.from_url",
        side_effect=ConnectionError("secret-redis-host:6380 password=supersecret"),
    ):
        response = client.get(reverse("health"))

    assert response.status_code == 503
    body = response.json()
    assert body == {
        "status": "error",
        "checks": {"database": "ok", "redis": "error"},
    }
    assert "supersecret" not in response.content.decode()


@pytest.mark.django_db
def test_health_returns_503_on_database_failure_and_leaks_no_details(client):
    mock_redis = MagicMock()
    mock_redis.ping.return_value = True
    mock_conn = MagicMock()
    mock_conn.cursor.side_effect = RuntimeError("internal pg error password=1234")

    with (
        patch("apps.common.views.redis.from_url", return_value=mock_redis),
        patch.dict("apps.common.views.connections", {"default": mock_conn}),
    ):
        response = client.get(reverse("health"))

    assert response.status_code == 503
    assert response.json() == {
        "status": "error",
        "checks": {"database": "error", "redis": "ok"},
    }
    assert "1234" not in response.content.decode()


@pytest.mark.django_db
def test_schema_and_docs_permissions(client):
    schema_url = reverse("schema")
    docs_url = reverse("docs")

    # Anonymous user rejected
    assert client.get(schema_url).status_code in (401, 403)
    assert client.get(docs_url).status_code in (401, 403)

    # Regular authenticated user rejected
    regular_user = User.objects.create_user(
        email="user@example.com",
        password="password123",
    )
    client.force_login(regular_user)
    assert client.get(schema_url).status_code == 403
    assert client.get(docs_url).status_code == 403

    # Staff user allowed
    staff_user = User.objects.create_user(
        email="staff@example.com",
        password="password123",
        is_staff=True,
    )
    client.force_login(staff_user)
    schema_resp = client.get(schema_url)
    docs_resp = client.get(docs_url)
    assert schema_resp.status_code == 200
    assert docs_resp.status_code == 200
    assert "/api/v1/health/" in schema_resp.content.decode()
