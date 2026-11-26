"""Single source of truth for job status transitions."""

from .models import Job, User

# (current_status, next_status) -> which side of the job may perform it
TRANSITIONS: dict[tuple[str, str], str] = {
    ("pending", "accepted"): "developer",
    ("pending", "rejected"): "developer",
    ("pending", "cancelled"): "client",
    ("accepted", "completed"): "client",
    ("accepted", "cancelled"): "client",
}


def can_transition(job: Job, user: User, new_status: str) -> bool:
    actor = TRANSITIONS.get((job.status, new_status))
    if actor == "developer":
        return user.id == job.developer_id
    if actor == "client":
        return user.id == job.client_id
    return False


def allowed_actions(job: Job, user: User) -> list[str]:
    return [new for (cur, new) in TRANSITIONS if cur == job.status and can_transition(job, user, new)]


def is_participant(job: Job, user: User) -> bool:
    return user.id in (job.client_id, job.developer_id) or user.role == "admin"
