from .base import *  # noqa: F403

DEBUG = False

SECRET_KEY = env(
    "SECRET_KEY",
    default="test-insecure-secret-key-not-for-production",
)

ALLOWED_HOSTS = env.list(
    "ALLOWED_HOSTS",
    default=["localhost", "127.0.0.1", "testserver"],
)

DATABASES = {
    "default": env.db(
        "DATABASE_URL",
        default="postgres://ranker:ranker@localhost:5433/ranker",
    ),
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}

MIDDLEWARE = [m for m in MIDDLEWARE if m != "whitenoise.middleware.WhiteNoiseMiddleware"]

FIREBASE_PROJECT_ID = env("FIREBASE_PROJECT_ID", default="demo-resume-ranker")

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "test-cache",
    }
}
