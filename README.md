# SpamShield AI (v3 — self-contained, no external services)

Production-style full-stack spam/phishing detector. **No Supabase, no external
auth provider, no external database** — everything runs locally with FastAPI
+ SQLite. This fixes the "shared Supabase project" conflicts from earlier
versions of this project.

## What changed from the Supabase version

- **Auth**: built in-house with bcrypt password hashing + JWT tokens, instead
  of Supabase Auth. Includes login-attempt lockout (5 wrong attempts = 15 min
  lockout, configurable).
- **Database**: SQLite file (`spamshield.db`), created automatically on first
  run via SQLAlchemy. No external project, no shared-project conflicts.
- **Trade-off**: no email-based password reset (no email service configured).
  If you forget your password, an admin has to reset it directly in the
  database, or you sign up with a new account. Worth knowing before you rely
  on this for anything beyond a portfolio project.

## New features in this version

- **Batch scanning** — upload up to 10 files at once (`MAX_BATCH_FILES` in
  `.env`), get a separate report per file
- **Model explainability** — each result shows the specific words that most
  influenced the prediction, derived from TF-IDF weight × model coefficient
- **CSV export** of full scan history
- **Daily scan quota** with a live "X scans remaining today" counter
  (`DAILY_SCAN_QUOTA` in `.env`, default 50)
- **URL reputation check** via Google Safe Browsing — optional, gracefully
  disabled if you don't set `SAFE_BROWSING_API_KEY`
- **Sender breach check** via HaveIBeenPwned — optional, gracefully disabled
  if you don't set `HIBP_API_KEY` (HIBP requires a paid key as of 2024)
- **Scheduled re-scans** — mark a result for automatic re-checking in 1h/24h/
  7 days; a self-contained background loop (no external cron needed) re-runs
  the URL reputation check when it's due
- **Login lockout** after repeated failed attempts
- **Shareable read-only report links** — no login required to view
- **Rank/title system** — "Novice Hunter" → "Legendary Sentinel" based on
  scan count
- **Achievements/badges** — unlockable based on scan history (first catch,
  10/100 scans, batch master, phishing hunter, sharer)
- **Developer API keys** — generate a key at `/developer` to call
  `POST /api/v1/predict` from your own scripts instead of a login token
- Themed result-reveal animation with screen-shake, animated dashboard
  counters, loading skeletons, mobile bottom nav, synthesized sound effects
  and ambient background music (Web Audio API, no audio files — different
  track per theme, off by default with a volume slider), empty-state
  illustrations, a themed cursor trail, a custom per-theme cursor icon,
  parallax background scrolling, an idle glow on the Analyze button, a
  periodic (~20s) replay of the theme-switch flash while browsing, and a
  first-visit onboarding tour — same 7 power-type themes as before, all
  still intact

## Project structure

```
spamshield-v3/
├── frontend/          # Next.js 15 app
├── backend/           # FastAPI service (SQLite + built-in auth)
├── model/             # training script + saved model artifacts
├── docker/
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Local setup

### 1. Train the model
```bash
cd model
pip install -r ../backend/requirements.txt
python train.py --data your_labeled_data.csv --out .
```
Ships with an 8-row bootstrap sample if you don't pass `--data` — fine for
testing the pipeline, not a real classifier. Swap in a real dataset (e.g. the
UCI SMS Spam Collection) before relying on results.

### 2. Backend
```bash
cd backend
cp ../.env.example .env
# Edit JWT_SECRET to a real random value:
#   python -c "import secrets; print(secrets.token_hex(32))"
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
The SQLite database and all tables are created automatically on first run.
Visit `http://localhost:8000/health` — should show `"model_loaded": true`.

### 3. Frontend
```bash
cd frontend
cp ../.env.example .env.local
npm install
npm run dev
```
Visit `http://localhost:3000`.

### 4. Make yourself an admin
There's no dashboard UI for this yet — after signing up, open the SQLite
database directly (e.g. with [DB Browser for SQLite](https://sqlitebrowser.org/))
and set `is_admin = 1` on your user row in the `users` table. Or, with the
backend stopped, run:
```bash
python -c "
import sqlite3
conn = sqlite3.connect('backend/spamshield.db')
conn.execute(\"update users set is_admin = 1 where email = 'you@example.com'\")
conn.commit()
"
```

### 5. Or run everything via Docker Compose
```bash
docker compose up --build
```

## Troubleshooting

- **`pip install` fails building `greenlet` (needs Microsoft Visual C++)** —
  common on Windows with Python 3.9, where no pre-built package exists for
  the newest greenlet release. Fix: `pip install greenlet==3.0.3` first,
  then re-run `pip install -r requirements.txt`.
- **`TypeError: unsupported operand type(s) for |: 'type' and 'NoneType'`** —
  means you're on Python 3.9, where the `str | None` type-hint syntax
  (added in 3.10) isn't supported. This codebase avoids that syntax
  throughout; if you see this error, check for `X | None` in any file you've
  hand-edited and replace it with `Optional[X]` from `typing`.

## Optional: URL reputation checking

Get a free API key at https://developers.google.com/safe-browsing/v4/get-started
and set `SAFE_BROWSING_API_KEY` in `backend/.env`. Without it, this feature
silently no-ops — predictions still work normally, just without the extra
signal.

## Deployment (free tier)

| Layer | Service | Notes |
|---|---|---|
| Frontend | Vercel | root dir `frontend/` |
| Backend | Render | root dir `backend/`, build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Database | None needed | SQLite file lives alongside the backend — on Render, attach a persistent disk so it survives restarts, otherwise it resets on every deploy |

## Tech stack
Next.js 15 · React 19 · TypeScript · Tailwind · FastAPI · SQLAlchemy · SQLite ·
scikit-learn · bcrypt · PyJWT · Docker · GitHub Actions
