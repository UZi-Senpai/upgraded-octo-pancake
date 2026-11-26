# DevHive 🐝

DevHive is a marketplace where **clients hire developers**. Developers build a profile, clients search and send hire requests, both sides chat on each job, and clients rate the developer when the work is done.

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS v4 (`frontend/`)
- **Backend:** FastAPI, SQLAlchemy 2, SQLite, JWT auth, bcrypt (`backend/`)
- **Docs:** SRS, use cases, UML/ER diagrams (`docs/`)

## Features
- Sign up as a **Developer** or a **Client**, then log in or out (JWT)
- Developer profiles: title, skills, hourly rate, links, bio, average rating, reviews
- Search developers by keyword, skill and maximum rate, and sort by rating or price
- Hire flow: **pending → accepted / declined → completed / cancelled**
- A chat thread for each job, updating live (polls every 4 s)
- 1–5 star reviews after completion, with the average shown everywhere
- Role-based dashboards with stats
- **Admin panel:** platform stats, ban or unban users, browse jobs, delete reviews

## Run it locally

You need **Python 3.12+** and **Node.js 20+**. Use two terminals.

### 1. Backend (port 8000)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
python seed.py                      # creates devhive.db with demo data (resets it!)
uvicorn app.main:app --reload --port 8000
```
Interactive API docs are at <http://localhost:8000/docs>.

### 2. Frontend (port 3000)
```bash
cd frontend
npm install
npm run dev
```
Then open <http://localhost:3000>.

### Demo accounts (created by `seed.py`)
| Role | Username | Password |
|---|---|---|
| Client | `ali` | `password123` |
| Developer | `ayesha` | `password123` |
| Admin | `admin` | `admin123` |

Other accounts are developers `bilal`, `sara`, `hamza`, `zainab` and `usman`, and clients `fatima` and `omar`. All use `password123`.

## Tests
```bash
cd backend
pytest
```
The tests cover sign-up and login, role checks, the job status rules, reviewing only after completion and only once, chat privacy for non-participants, search filters, and admin banning.

## Project structure
```
backend/
  app/
    main.py          FastAPI app + CORS + routers
    models.py        SQLAlchemy models (User, DeveloperProfile, Job, Review, Message)
    schemas.py       Pydantic request/response models
    security.py      bcrypt hashing, JWT, get_current_user, require_role
    job_rules.py     job status transition rules (single source of truth)
    serializers.py   ORM -> API response helpers, rating aggregation
    routers/         auth, users, developers, jobs (+messages, reviews), admin
  seed.py            demo data
  tests/             pytest suite
frontend/src/
  app/               pages: /, /login, /signup, /devs, /devs/[username], /devs/[username]/hire,
                     /dashboard, /jobs/[id], /profile/edit, /admin
  components/        Navbar, DevCard, ChatBox, StarRating, StatusBadge, Avatar, ui
  context/           AuthContext (current user + token)
  lib/               api client, types, formatters
docs/                SRS.md, use-cases.md, diagrams.md
```

## Configuration
| Variable | Where | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | `http://localhost:8000` |
| `DEVHIVE_SECRET` | backend environment | dev-only secret (**change it in production**) |
| `DEVHIVE_DB` | backend environment | `sqlite:///./devhive.db` |
| `DEVHIVE_CORS` | backend environment | `http://localhost:3000,http://127.0.0.1:3000` |
