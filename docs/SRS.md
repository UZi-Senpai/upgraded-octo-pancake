# Software Requirements Specification: DevHive

**Version:** 1.0 (MVP) · **Date:** November 2026

## 1. Introduction

### 1.1 Purpose
This document describes the requirements for **DevHive**, a web marketplace for hiring software developers. Developers create public profiles. Clients search for developers, send hire requests, talk with them in a chat thread for each job, and rate them after the job is done.

### 1.2 Scope
The MVP covers:
- user accounts
- developer profiles
- searching for developers
- the hiring workflow
- messaging for each job
- ratings and reviews
- an admin panel

Online payments are **out of scope**. Budgets are recorded for information only.

### 1.3 Definitions
| Term | Meaning |
|---|---|
| Developer | A user who offers development services and can be hired |
| Client | A user who hires developers |
| Admin | A platform operator who moderates users and content |
| Job | A hire request from one client to one developer, with a title, description, budget and status |
| Review | A 1–5 star rating and optional comment left by a client on a completed job |
| JWT | JSON Web Token, used to authenticate API requests |

### 1.4 System overview
DevHive is a two-tier web application:
- **Frontend:** static pages written in HTML5, CSS3, **Bootstrap 5** and vanilla JavaScript.
- **Backend:** a FastAPI REST API (Python) using SQLAlchemy and an **SQLite** database.

FastAPI serves both the web pages and the API from a single server (port 8000). The pages call the API with `fetch()` using JSON, and every request carries a bearer JWT.

## 2. Overall description

### 2.1 User classes
| Class | Description | Privileges |
|---|---|---|
| Guest | Visitor who is not logged in | Browse and search developers, view profiles and reviews, sign up, log in |
| Client | Registered hiring user | Everything a Guest can do, plus hire developers, cancel or complete their jobs, chat, leave reviews, edit own profile |
| Developer | Registered service provider | Everything a Guest can do, plus edit developer profile, accept or decline requests, chat |
| Admin | Platform operator (created by the seed script, never through sign-up) | List all users, ban or unban users, read any job's chat |

### 2.2 Operating environment
- Any modern browser (Chrome, Edge, Firefox, Safari), desktop or mobile.
- Server: Python 3.12+ (no Node.js or build step needed). Runs on Windows, macOS or Linux.

### 2.3 Constraints and assumptions
- No payment processing. Budget is information only.
- Chat uses short polling every 4 seconds instead of WebSockets.
- A job always involves exactly one client and one developer.
- Skills are stored as free-text tags separated by commas.

## 3. Functional requirements

### 3.1 Accounts and authentication
| ID | Requirement |
|---|---|
| FR-1 | A guest shall be able to sign up as a **Developer** or a **Client** with name, unique username, unique email and password (at least 6 characters). |
| FR-2 | Developers may also give a title, skills and hourly rate at sign-up. |
| FR-3 | Users shall log in with their email or username and password. On success the system returns a JWT that is valid for 24 hours. |
| FR-4 | Passwords shall be stored only as bcrypt hashes. |
| FR-5 | A banned user shall not be able to log in, and any token they already hold shall be rejected. |
| FR-6 | Users shall be able to log out, which discards the token in the browser. |

### 3.2 Profiles
| ID | Requirement |
|---|---|
| FR-7 | Any user can edit their name and bio. |
| FR-8 | Developers can edit their title, skills, hourly rate, GitHub URL and portfolio URL. |
| FR-9 | Each developer has a public profile page. It shows bio, skills, rate, number of completed jobs, average rating and all reviews. |

### 3.3 Search
| ID | Requirement |
|---|---|
| FR-10 | Anyone can list developers, best rated first, and search them by keyword (name, username, title, skills or bio). |
| FR-11 | Banned developers shall not appear in search results or on public profile pages. |

### 3.4 Hiring workflow
| ID | Requirement |
|---|---|
| FR-12 | A client can send a hire request (job) to a developer with a title, description (at least 10 characters) and budget (greater than 0). The job starts as **pending**. |
| FR-13 | Only clients can create jobs. A user cannot hire themselves. |
| FR-14 | The job's developer can **accept** or **decline** a pending job. |
| FR-15 | The job's client can **cancel** a pending or accepted job. |
| FR-16 | The job's client can mark an accepted job **completed**. |
| FR-17 | No other status change is allowed. Invalid changes are rejected with HTTP 400. |
| FR-18 | Each user has a dashboard listing their jobs with status and the actions they are allowed to take. |

### 3.5 Messaging
| ID | Requirement |
|---|---|
| FR-19 | Each job has a message thread. Only the job's client and developer can post to it. Admins can read it. |
| FR-20 | New messages appear for the other participant within about 4 seconds without reloading the page. |
| FR-21 | Messages cannot be sent on declined or cancelled jobs. |

### 3.6 Reviews
| ID | Requirement |
|---|---|
| FR-22 | After a job is completed, its client can leave **one** review: a 1–5 star rating and an optional comment. |
| FR-23 | A developer's average rating and review count are calculated from all of their reviews and shown on cards and profiles. |

### 3.7 Administration
| ID | Requirement |
|---|---|
| FR-24 | The admin can see a list of all users with their role and status. |
| FR-25 | The admin can ban or unban any non-admin user. |

## 4. Non-functional requirements
| ID | Category | Requirement |
|---|---|---|
| NFR-1 | Security | Every endpoint that changes data requires a valid JWT. Role and ownership checks are enforced **on the server**. |
| NFR-2 | Security | Users who are not participants get **404** for a job's endpoints, so they cannot even confirm the job exists. |
| NFR-3 | Security | All input is validated with Pydantic, covering lengths, ranges, email format and allowed username characters. |
| NFR-4 | Usability | The interface is responsive and works on mobile widths down to 360 px. |
| NFR-5 | Usability | Error messages are readable, for example "Email is already taken". |
| NFR-6 | Performance | API responses for the seed data set return in under 200 ms on a local machine. |
| NFR-7 | Maintainability | Job status rules live in one module (`backend/app/job_rules.py`). |
| NFR-8 | Testability | The backend has an automated test suite (`pytest`) covering the main business rules. |
| NFR-9 | Portability | The database is a single SQLite file and needs no separate database server. |
| NFR-10 | Documentation | The API is self-documented with OpenAPI/Swagger at `/docs`. |

## 5. External interfaces
- **User interface:** HTML/Bootstrap pages served at `http://localhost:8000/` (`index.html`, `login.html`, `signup.html`, `developer.html`, `dashboard.html`, `job.html`, `profile.html`, `admin.html`).
- **API:** REST/JSON on the same server (port 8000). The full specification is at `http://localhost:8000/docs`.

| Method | Endpoint | Who |
|---|---|---|
| POST | `/auth/signup`, `/auth/login` | Guest |
| GET | `/auth/me` | Logged in |
| PUT | `/users/me` | Logged in |
| PUT | `/developers/me` | Developer |
| GET | `/developers`, `/developers/{username}` | Anyone |
| POST | `/jobs` | Client |
| GET | `/jobs/mine`, `/jobs/{id}` | Participant |
| PATCH | `/jobs/{id}/status` | Participant (rule-checked) |
| GET/POST | `/jobs/{id}/messages` | Participant (GET is also open to admins) |
| POST | `/jobs/{id}/review` | The job's client |
| GET | `/admin/users` | Admin |
| PATCH | `/admin/users/{id}/ban` | Admin |

## 6. Future enhancements (post-MVP)
- Payment escrow (Stripe), with the developer paid out when the job is completed
- Real-time chat over WebSockets, with file attachments
- Fixed-price "gigs" or service listings
- Search filters (skill, price range, sorting) and dashboard statistics
- Admin moderation of jobs and reviews
- Email notifications and password reset
- Developer verification badges and portfolio image uploads
