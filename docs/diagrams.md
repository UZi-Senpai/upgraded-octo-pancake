# UML and ER Diagrams: DevHive

All diagrams use **Mermaid**. They render directly on GitHub, in VS Code (with the *Markdown Preview Mermaid Support* extension), and at <https://mermaid.live>, where you can export them to PNG or SVG for your report.

## 1. System architecture

```mermaid
flowchart LR
    B["Browser<br/>HTML + Bootstrap + JS"] -->|"GET pages<br/>index.html, job.html …"| STATIC["StaticFiles<br/>/web folder"]
    B -->|"fetch() REST / JSON + JWT"| API["FastAPI routers<br/>/auth /developers /jobs /admin"]
    subgraph Server["FastAPI server · localhost:8000"]
        STATIC
        API
    end
    API --> ORM[SQLAlchemy ORM]
    ORM --> DB[("SQLite<br/>devhive.db")]
```

## 2. Entity-Relationship diagram

```mermaid
erDiagram
    USER ||--o| DEVELOPER_PROFILE : "has (if developer)"
    USER ||--o{ JOB : "creates as client"
    USER ||--o{ JOB : "is hired as developer"
    JOB ||--o| REVIEW : "receives"
    JOB ||--o{ MESSAGE : "contains"
    USER ||--o{ MESSAGE : "sends"

    USER {
        int id PK
        string name
        string username UK
        string email UK
        string password_hash
        string role "developer | client | admin"
        text bio
        string avatar_url
        bool is_banned
        datetime created_at
    }
    DEVELOPER_PROFILE {
        int id PK
        int user_id FK, UK
        string title
        string skills "comma separated"
        float hourly_rate
        string portfolio_url
        string github_url
    }
    JOB {
        int id PK
        int client_id FK
        int developer_id FK
        string title
        text description
        float budget
        string status "pending | accepted | rejected | completed | cancelled"
        datetime created_at
        datetime updated_at
    }
    REVIEW {
        int id PK
        int job_id FK, UK
        int rating "1..5"
        text comment
        datetime created_at
    }
    MESSAGE {
        int id PK
        int job_id FK
        int sender_id FK
        text body
        datetime created_at
    }
```

## 3. Class diagram (backend domain)

```mermaid
classDiagram
    class User {
        +int id
        +str name
        +str username
        +str email
        -str password_hash
        +str role
        +str bio
        +bool is_banned
    }
    class DeveloperProfile {
        +str title
        +str skills
        +float hourly_rate
        +str portfolio_url
        +str github_url
    }
    class Job {
        +int id
        +str title
        +str description
        +float budget
        +str status
    }
    class Review {
        +int rating
        +str comment
    }
    class Message {
        +str body
        +datetime created_at
    }
    class JobRules {
        <<module>>
        +TRANSITIONS dict
        +can_transition(job, user, new_status) bool
        +allowed_actions(job, user) list
        +is_participant(job, user) bool
    }
    class Security {
        <<module>>
        +hash_password(pw) str
        +verify_password(pw, hash) bool
        +create_token(user_id) str
        +get_current_user(token) User
        +require_role(*roles)
    }

    User "1" -- "0..1" DeveloperProfile : profile
    User "1" -- "*" Job : client
    User "1" -- "*" Job : developer
    Job "1" -- "0..1" Review : review
    Job "1" -- "*" Message : messages
    User "1" -- "*" Message : sender
    JobRules ..> Job : validates
    Security ..> User : authenticates
```

## 4. Job status state diagram

```mermaid
stateDiagram-v2
    [*] --> pending : Client sends hire request
    pending --> accepted : Developer accepts
    pending --> rejected : Developer declines
    pending --> cancelled : Client cancels
    accepted --> completed : Client marks completed
    accepted --> cancelled : Client cancels
    completed --> [*] : Client may leave 1 review
    rejected --> [*]
    cancelled --> [*]
```

## 5. Sequence diagram: hire → chat → complete → review

```mermaid
sequenceDiagram
    actor C as Client
    actor D as Developer
    participant FE as Web page (JS)
    participant API as FastAPI
    participant DB as SQLite

    C->>FE: Fill hire form
    FE->>API: POST /jobs {developer_username, title, description, budget}
    API->>API: require_role("client")
    API->>DB: INSERT job (status = pending)
    API-->>FE: 201 Job
    D->>FE: Open dashboard
    FE->>API: GET /jobs/mine
    API-->>FE: jobs (actions: [accepted, rejected])
    D->>FE: Click "Accept"
    FE->>API: PATCH /jobs/{id}/status {accepted}
    API->>API: can_transition(job, dev, "accepted")
    API->>DB: UPDATE job status
    API-->>FE: 200 Job

    loop every 4 s
        FE->>API: GET /jobs/{id}/messages?after_id=n
        API-->>FE: new messages
    end
    C->>FE: Send message
    FE->>API: POST /jobs/{id}/messages
    API->>DB: INSERT message

    C->>FE: Mark as completed
    FE->>API: PATCH /jobs/{id}/status {completed}
    API-->>FE: 200 Job (can_review = true)
    C->>FE: 5 stars + comment
    FE->>API: POST /jobs/{id}/review
    API->>API: status == completed AND user == client AND no review yet
    API->>DB: INSERT review
    API-->>FE: 201 Review
    Note over FE,DB: Developer's average rating is recalculated with AVG(rating)
```

## 6. Sequence diagram: authentication

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Web page (JS)
    participant API as FastAPI
    participant DB as SQLite
    U->>FE: email/username + password
    FE->>API: POST /auth/login
    API->>DB: SELECT user
    API->>API: bcrypt.checkpw, check is_banned
    API-->>FE: {access_token: JWT}
    FE->>FE: save token in localStorage
    FE->>API: GET /auth/me (Authorization: Bearer JWT)
    API->>API: decode JWT, load user, reject if banned
    API-->>FE: User
```
