# Resume Ranker Backend

Django 5.2 + Django REST Framework backend for Resume Ranker HR.

## Run with Docker (recommended)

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
# Edit .env with your local DATABASE_URL and REDIS_URL if different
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
- OpenAPI schema: `http://localhost:8000/api/v1/schema/`
- Swagger UI docs: `http://localhost:8000/api/v1/docs/`
- Django admin: `http://localhost:8000/admin/`
