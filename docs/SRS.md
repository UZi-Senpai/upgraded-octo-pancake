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
- **Frontend:** Next.js (React, TypeScript, Tailwind CSS), rendered in the browser.
- **Backend:** a FastAPI REST API (Python) using SQLAlchemy and an **SQLite** database.

The frontend talks to the backend over HTTPS/JSON. Requests carry a bearer JWT.

## 2. Overall description

### 2.1 User classes
| Class | Description | Privileges |
|---|---|---|
| Guest | Visitor who is not logged in | Browse and search developers, view profiles and reviews, sign up, log in |
| Client | Registered hiring user | Everything a Guest can do, plus hire developers, cancel or complete their jobs, chat, leave reviews, edit own profile |
| Developer | Registered service provider | Everything a Guest can do, plus edit developer profile, accept or decline requests, chat |
| Admin | Platform operator (created by the seed script, never through sign-up) | View statistics, list users and jobs, ban or unban users, delete reviews, read any job's chat |

### 2.2 Operating environment
- Any modern browser (Chrome, Edge, Firefox, Safari), desktop or mobile.
- Server: Python 3.12+ and Node.js 20+. Runs on Windows, macOS or Linux.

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
| FR-6 | Users shall be able to log out, which discards the token on the client side. |

### 3.2 Profiles
| ID | Requirement |
|---|---|
| FR-7 | Any user can edit their name, bio and avatar URL. |
| FR-8 | Developers can edit their title, skills, hourly rate, GitHub URL and portfolio URL. |
| FR-9 | Each developer has a public profile page. It shows bio, skills, rate, number of completed jobs, average rating and all reviews. |

### 3.3 Search
| ID | Requirement |
|---|---|
| FR-10 | Anyone can list developers, filtered by keyword (name, username, title, skills, bio), by skill, and by maximum hourly rate. |
| FR-11 | Results can be sorted by top rated, lowest rate, highest rate or newest. |
| FR-12 | Banned developers shall not appear in search results or on public profile pages. |

### 3.4 Hiring workflow
| ID | Requirement |
|---|---|
| FR-13 | A client can send a hire request (job) to a developer with a title, description (at least 10 characters) and budget (greater than 0). The job starts as **pending**. |
| FR-14 | Only clients can create jobs. A user cannot hire themselves. |
| FR-15 | The job's developer can **accept** or **decline** a pending job. |
| FR-16 | The job's client can **cancel** a pending or accepted job. |
| FR-17 | The job's client can mark an accepted job **completed**. |
| FR-18 | No other status change is allowed. Invalid changes are rejected with HTTP 400. |
| FR-19 | Each user has a dashboard. It lists their jobs grouped as Active, Completed and Closed, with summary statistics. |

### 3.5 Messaging
| ID | Requirement |
|---|---|
| FR-20 | Each job has a message thread. Only the job's client and developer can post to it. Admins can read it. |
| FR-21 | New messages appear for the other participant within about 4 seconds without reloading the page. |
| FR-22 | Messages cannot be sent on declined or cancelled jobs. |

### 3.6 Reviews
| ID | Requirement |
|---|---|
| FR-23 | After a job is completed, its client can leave **one** review: a 1–5 star rating and an optional comment. |
| FR-24 | A developer's average rating and review count are calculated from all of their reviews and shown on cards and profiles. |

### 3.7 Administration
| ID | Requirement |
|---|---|
| FR-25 | The admin can view platform statistics: user counts by role, banned users, jobs by status, reviews, average rating and messages. |
| FR-26 | The admin can search users and ban or unban any non-admin user. |
| FR-27 | The admin can list all jobs and open any job. |
| FR-28 | The admin can delete inappropriate reviews. |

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
- **User interface:** the Next.js web app on port 3000.
- **API:** REST/JSON on port 8000. The full specification is at `http://localhost:8000/docs`.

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
| GET | `/admin/stats`, `/admin/users`, `/admin/jobs` | Admin |
| PATCH | `/admin/users/{id}/ban` | Admin |
| DELETE | `/admin/reviews/{id}` | Admin |

## 6. Future enhancements (post-MVP)
- Payment escrow (Stripe), with the developer paid out when the job is completed
- Real-time chat over WebSockets, with file attachments
- Fixed-price "gigs" or service listings
- Email notifications and password reset
- Developer verification badges and portfolio image uploads
