# Resume Ranker Frontend

Next.js 16 App Router frontend for Resume Ranker HR.

## Setup

1. Copy `.env.example` to `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. For local development against the Firebase Auth emulator, use placeholder Firebase Web values in `.env.local` and set:
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
   NEXT_PUBLIC_FIREBASE_API_KEY=demo-api-key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-resume-ranker.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-resume-ranker
   NEXT_PUBLIC_FIREBASE_APP_ID=1:000000000000:web:demo
   NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099
   ```
   For production or real Firebase testing, replace these with the Firebase project values from the Firebase console and leave `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL` blank.

## Run emulator, backend, and frontend together

1. **Terminal 1 — Firebase Auth emulator** (from the repository root):
   ```powershell
   npx firebase-tools emulators:start --only auth
   ```
2. **Terminal 2 — Django backend** (from `backend/`):
   ```powershell
   .\.venv\Scripts\Activate.ps1
   python manage.py runserver
   ```
   *(Ensure `backend/.env` has `FIREBASE_PROJECT_ID=demo-resume-ranker` and `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` when using the emulator.)*
3. **Terminal 3 — Next.js frontend** (from `frontend/`):
   ```powershell
   npm install
   npm run dev
   ```

Open `http://localhost:3000`.

## Checks

From `frontend/`:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
