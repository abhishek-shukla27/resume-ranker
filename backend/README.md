# Resume Ranker Backend

Django 5.2 + Django REST Framework backend for Resume Ranker HR.

## Firebase verification & credentials decision

`firebase_admin.auth.verify_id_token` was tested against `firebase-admin==7.8.0`:

- **Auth emulator (`FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`):** Works with only `FIREBASE_PROJECT_ID` (default `demo-resume-ranker`) and no service account key.
- **Production (no emulator):** Calling `firebase_admin.initialize_app(options={"projectId": ...})` without `credential` triggers `ApplicationDefault()`, which fails with `DefaultCredentialsError` outside GCP when `GOOGLE_APPLICATION_CREDENTIALS` is unset. However, `verify_id_token(..., check_revoked=False)` only reads Google's public certificates. Therefore `apps/accounts/authentication.py` passes `AnonymousCredentials()` when neither `FIREBASE_AUTH_EMULATOR_HOST` nor `GOOGLE_APPLICATION_CREDENTIALS` is set—requiring **no service account key file** in development or production (while still supporting `GOOGLE_APPLICATION_CREDENTIALS` if you store a key outside the repo).

## Run with Firebase Auth emulator, backend, and frontend together

Open three terminals from the repository root:

1. **Terminal 1 — Firebase Auth emulator** (from repo root):
   ```powershell
   npx firebase-tools emulators:start --only auth
   ```
2. **Terminal 2 — Django backend** (from `backend/`):
   With Docker:
   ```powershell
   docker compose up --build -d
   ```
   Or on Windows without Docker (set `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` and `FIREBASE_PROJECT_ID=demo-resume-ranker` in `backend/.env`):
   ```powershell
   .\.venv\Scripts\Activate.ps1
   python manage.py migrate
   python manage.py runserver
   ```
3. **Terminal 3 — Next.js frontend** (from `frontend/`):
   ```powershell
   npm run dev
   ```

## Run with Docker (standalone backend)

From `backend/`:

```bash
docker compose up --build -d
docker compose ps
```

Create a superuser for `/admin/`:

```bash
docker compose exec web python manage.py createsuperuser
```

Run checks:

```bash
docker compose exec web ruff check .
docker compose exec web ruff format --check .
docker compose exec web python manage.py makemigrations --check --dry-run
docker compose exec web pytest
```

Stop containers:

```bash
docker compose down
```

## Run on Windows without Docker

Requires Python 3.11+, PostgreSQL 16+, and Redis (or Memurai/WSL Redis).

From `backend/`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
# Edit .env with your local DATABASE_URL, REDIS_URL, FIREBASE_PROJECT_ID, and FIREBASE_AUTH_EMULATOR_HOST
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Run checks in Windows PowerShell:

```powershell
ruff check .
ruff format --check .
$env:DJANGO_SETTINGS_MODULE = "config.settings.test"
python manage.py makemigrations --check --dry-run
Remove-Item Env:DJANGO_SETTINGS_MODULE
pytest
```

## URLs

- Health check: `http://localhost:8000/api/v1/health/`
- Current user: `http://localhost:8000/api/v1/me/`
- Onboarding: `http://localhost:8000/api/v1/onboarding/organization/`
- OpenAPI schema: `http://localhost:8000/api/v1/schema/`
- Swagger UI docs: `http://localhost:8000/api/v1/docs/`
- Django admin: `http://localhost:8000/admin/`
