# Use Cases: DevHive

## Actors
- **Guest:** a visitor who is not logged in.
- **Client:** hires developers.
- **Developer:** gets hired.
- **Admin:** moderates the platform.

## Use-case diagram

```mermaid
flowchart LR
    Guest([Guest])
    Client([Client])
    Dev([Developer])
    Admin([Admin])

    subgraph DevHive
        UC1((Register))
        UC2((Log in))
        UC3((Search developers))
        UC4((View developer profile))
        UC5((Edit profile))
        UC6((Hire developer))
        UC7((Accept / decline job))
        UC8((Cancel job))
        UC9((Chat on job))
        UC10((Mark job completed))
        UC11((Rate & review developer))
        UC12((View dashboard))
        UC13((Ban / unban user))
        UC14((Delete review))
        UC15((View platform stats))
    end

    Guest --- UC1 & UC2 & UC3 & UC4
    Client --- UC3 & UC4 & UC5 & UC6 & UC8 & UC9 & UC10 & UC11 & UC12
    Dev --- UC3 & UC4 & UC5 & UC7 & UC9 & UC12
    Admin --- UC13 & UC14 & UC15 & UC2
```

> Client and Developer are both specialisations of a *Registered User*, and both inherit **Log in** and **Edit profile**.

---

## UC-1 Register
| | |
|---|---|
| **Actor** | Guest |
| **Precondition** | Not logged in |
| **Main flow** | 1. Guest opens *Join DevHive*. 2. Chooses **Developer** or **Client**. 3. Enters name, username, email and password. A developer may also enter title, skills and rate. 4. Submits the form. 5. The system validates the input, hashes the password, creates the account, and logs the user in. 6. A developer is taken to *Edit profile*. A client is taken to *Find developers*. |
| **Alternate flows** | 5a. Email or username already taken: show "Email is already taken" and stay on the form. 5b. Invalid input (short password, bad email): show the validation message. |
| **Postcondition** | A user account exists and a session token is stored. |

## UC-2 Log in
| | |
|---|---|
| **Actor** | Guest, or any registered user |
| **Main flow** | 1. Enter email or username and password. 2. The system verifies the credentials and returns a JWT. 3. The user is taken to the Dashboard, or to the Admin panel if they are an admin. |
| **Alternate flows** | 2a. Wrong credentials: "Wrong email/username or password". 2b. Banned account: "Your account has been banned". |

## UC-3 Search developers
| | |
|---|---|
| **Actor** | Any |
| **Main flow** | 1. Open *Find developers*. 2. Enter a keyword, skill or maximum rate, and choose a sort order. 3. The system shows matching developer cards with rating and rate. |
| **Alternate flow** | 3a. No match: show an empty state with a hint to change the filters. |

## UC-6 Hire developer
| | |
|---|---|
| **Actor** | Client |
| **Precondition** | Logged in as a client. The developer exists and is not banned. |
| **Main flow** | 1. The client opens the developer's profile and clicks **Hire**. 2. Enters job title, description and budget. 3. Submits. 4. The system creates a job with status **pending**. 5. The client is taken to the job page. |
| **Alternate flows** | 1a. Not logged in: redirect to Log in. 1b. Logged in as a developer: the Hire button is replaced by an explanatory message, and the API returns 403. |
| **Postcondition** | The job appears in the developer's dashboard under *New requests*. |

## UC-7 Accept / decline job
| | |
|---|---|
| **Actor** | Developer |
| **Precondition** | A job is **pending** and assigned to this developer. |
| **Main flow** | 1. The developer opens the dashboard or the job page. 2. Clicks **Accept** or **Decline**. 3. The system checks the transition rule and updates the status to **accepted** or **rejected**. |
| **Alternate flow** | 3a. Transition not allowed (for example, the job was already cancelled): error message, no change. |

## UC-9 Chat on job
| | |
|---|---|
| **Actor** | Client, Developer (Admin can read only) |
| **Precondition** | The user is a participant of the job. The job is not declined or cancelled. |
| **Main flow** | 1. Open the job page. 2. Type a message and press **Send**. 3. The system stores it. 4. The other participant's page polls every 4 s and shows the new message. |
| **Alternate flows** | 1a. Not a participant: "Job not found" (404). 2a. Job is closed: the input is replaced with "This conversation is closed". |

## UC-10 Mark job completed
| | |
|---|---|
| **Actor** | Client |
| **Precondition** | The job is **accepted** and belongs to this client. |
| **Main flow** | 1. Click **Mark as completed** and confirm. 2. The status becomes **completed**. 3. The review form appears. |

## UC-11 Rate & review developer
| | |
|---|---|
| **Actor** | Client |
| **Precondition** | The job is **completed**, belongs to this client, and has no review yet. |
| **Main flow** | 1. Choose 1–5 stars and optionally write a comment. 2. Submit. 3. The system saves the review. The developer's average rating updates on their profile and cards. |
| **Alternate flows** | 1a. No stars chosen: "Please choose a star rating". 2a. Already reviewed: 409, "You already reviewed this job". |

## UC-13 Ban / unban user
| | |
|---|---|
| **Actor** | Admin |
| **Main flow** | 1. Open Admin, then the **Users** tab. 2. Search for the user. 3. Click **Ban** and confirm. 4. The system marks the user as banned. They are logged out on their next request and hidden from search. |
| **Alternate flow** | 3a. The target is an admin: not allowed. 3b. Clicking **Unban** restores access. |

## UC-14 Delete review
| | |
|---|---|
| **Actor** | Admin |
| **Main flow** | 1. Open Admin, then the **Reviews** tab. 2. Click **Delete** on a review and confirm. 3. The review is removed and the developer's average is recalculated. |
