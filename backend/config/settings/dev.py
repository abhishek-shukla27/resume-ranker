from .base import *  # noqa: F403

DEBUG = True

SECRET_KEY = env(
    "SECRET_KEY",
    default="dev-insecure-secret-key-change-in-production",
)

ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["localhost", "127.0.0.1"])

DATABASES = {
    "default": env.db(
        "DATABASE_URL",
        default="postgres://ranker:ranker@localhost:5433/ranker",
    ),
}

CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=["http://localhost:3000"],
)

FIREBASE_PROJECT_ID = env("FIREBASE_PROJECT_ID", default="demo-resume-ranker")

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "dev-cache",
    }
}

SPECTACULAR_SETTINGS = {
    **SPECTACULAR_SETTINGS,
    "SERVE_PERMISSIONS": ["rest_framework.permissions.AllowAny"],
}
