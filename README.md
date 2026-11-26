# DevHive 🐝

DevHive is a simple marketplace where **clients hire developers**. Developers build a profile, clients search and send hire requests, both sides chat on each job, and clients rate the developer when the work is done.

- **Frontend:** HTML, CSS, **Bootstrap 5**, vanilla JavaScript (`web/`)
- **Backend:** Python **FastAPI**, SQLAlchemy, **SQLite**, JWT login, bcrypt passwords (`backend/`)
- **Docs:** SRS, use cases, UML/ER diagrams (`docs/`)

There is only one server. FastAPI serves both the web pages and the API.

## Features
- Sign up as a **Developer** or a **Client**, then log in or out
- Browse developers (best rated first) and search by name or skill
- Developer profile: skills, hourly rate, links, average rating and reviews
- Hire flow: **pending → accepted / declined → completed / cancelled**
- A chat for each job (new messages appear every 4 seconds)
- 1–5 star review after a job is completed
- Dashboard listing your jobs, with action buttons
- Admin page: list users, ban or unban them

## How to run

You only need **Python 3.12+**.

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
python seed.py                      # creates devhive.db with demo data (resets it!)
uvicorn app.main:app --reload
```

Then open **http://localhost:8000**. API documentation is at http://localhost:8000/docs.

### Demo accounts (created by `seed.py`)
| Role | Username | Password |
|---|---|---|
| Client | `ali` | `password123` |
| Developer | `ayesha` | `password123` |
| Admin | `admin` | `admin123` |

Other accounts are developers `bilal`, `sara`, `hamza`, `zainab` and `usman`, and clients `fatima` and `omar`. All use `password123`.

**Try the full flow:** log in as `ali` and hire a developer. In a second browser (or a private window), log in as that developer, accept the job and chat. Back as `ali`, mark the job completed and leave a review.

## Tests
```bash
cd backend
pytest
```

## Project structure
```
web/                    the website (open via the server, not by double-clicking)
  index.html            browse + search developers
  login.html            log in
  signup.html           create account (developer or client)
  developer.html        developer profile, reviews, hire form   (?u=username)
  dashboard.html        my jobs + accept/decline/complete/cancel
  job.html              job details, chat, review form           (?id=jobId)
  profile.html          edit my profile
  admin.html            users list, ban/unban
  css/style.css         small custom styles on top of Bootstrap
  js/app.js             shared code: api() fetch helper, login token, navbar, helpers

backend/
  app/main.py           FastAPI app: API routers + serves the web/ folder
  app/models.py         database tables (User, DeveloperProfile, Job, Review, Message)
  app/schemas.py        request/response validation (Pydantic)
  app/security.py       password hashing, JWT tokens, role checks
  app/job_rules.py      which status changes are allowed, and by whom
  app/serializers.py    turns database rows into API responses
  app/routers/          auth, users, developers, jobs (+ messages, reviews), admin
  seed.py               demo data
  tests/                pytest tests

docs/                   SRS.md, use-cases.md, diagrams.md
```

## How it works (short version)
1. Every page loads Bootstrap and `js/app.js`, then runs a small script.
2. The script calls the API with `api("/developers")`. That is a `fetch()` call that sends the login token stored in `localStorage`.
3. FastAPI checks the token and the user's role, reads or writes SQLite, and returns JSON.
4. The script turns the JSON into HTML and puts it on the page.
