from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..job_rules import can_transition, is_participant
from ..models import Job, Message, Review, User
from ..security import get_current_user, require_role
from ..serializers import job_out, review_out, user_brief

router = APIRouter(prefix="/jobs", tags=["jobs"])


def get_visible_job(job_id: int, user: User, db: Session) -> Job:
    """Return the job, or 404 if it doesn't exist OR the user isn't part of it."""
    job = db.get(Job, job_id)
    if job is None or not is_participant(job, user):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    return job


@router.post("", response_model=schemas.JobOut, status_code=201)
def create_job(
    data: schemas.JobCreate,
    client: User = Depends(require_role("client")),
    db: Session = Depends(get_db),
):
    dev = db.scalar(select(User).where(User.username == data.developer_username.lower()))
    if dev is None or dev.role != "developer" or dev.is_banned:
        raise HTTPException(404, "Developer not found")
    if dev.id == client.id:
        raise HTTPException(400, "You cannot hire yourself")
    job = Job(
        client_id=client.id,
        developer_id=dev.id,
        title=data.title.strip(),
        description=data.description.strip(),
        budget=data.budget,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job_out(job, client)


@router.get("/mine", response_model=schemas.MyJobsOut)
def my_jobs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    jobs = db.scalars(
        select(Job).where(or_(Job.client_id == user.id, Job.developer_id == user.id)).order_by(Job.updated_at.desc())
    ).all()
    return schemas.MyJobsOut(
        as_client=[job_out(j, user) for j in jobs if j.client_id == user.id],
        as_developer=[job_out(j, user) for j in jobs if j.developer_id == user.id],
    )


@router.get("/{job_id}", response_model=schemas.JobOut)
def get_job(job_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return job_out(get_visible_job(job_id, user, db), user)


@router.patch("/{job_id}/status", response_model=schemas.JobOut)
def update_status(
    job_id: int,
    data: schemas.StatusUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = get_visible_job(job_id, user, db)
    if not can_transition(job, user, data.status):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, f"You can't change this job from '{job.status}' to '{data.status}'"
        )
    job.status = data.status
    db.commit()
    db.refresh(job)
    return job_out(job, user)


# ---------- messages ----------
@router.get("/{job_id}/messages", response_model=list[schemas.MessageOut], tags=["messages"])
def list_messages(
    job_id: int, after_id: int = 0, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    job = get_visible_job(job_id, user, db)
    msgs = db.scalars(select(Message).where(Message.job_id == job.id, Message.id > after_id).order_by(Message.id))
    return [schemas.MessageOut(id=m.id, body=m.body, created_at=m.created_at, sender=user_brief(m.sender)) for m in msgs]


@router.post("/{job_id}/messages", response_model=schemas.MessageOut, status_code=201, tags=["messages"])
def send_message(
    job_id: int, data: schemas.MessageIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    job = get_visible_job(job_id, user, db)
    if user.id not in (job.client_id, job.developer_id):
        raise HTTPException(403, "Only the client and developer can chat on this job")
    if job.status in ("rejected", "cancelled"):
        raise HTTPException(400, "This job is closed")
    msg = Message(job_id=job.id, sender_id=user.id, body=data.body.strip())
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return schemas.MessageOut(id=msg.id, body=msg.body, created_at=msg.created_at, sender=user_brief(user))


# ---------- reviews ----------
@router.post("/{job_id}/review", response_model=schemas.ReviewOut, status_code=201, tags=["reviews"])
def create_review(
    job_id: int, data: schemas.ReviewIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    job = get_visible_job(job_id, user, db)
    if user.id != job.client_id:
        raise HTTPException(403, "Only the client who hired can review")
    if job.status != "completed":
        raise HTTPException(400, "You can only review a completed job")
    if job.review is not None:
        raise HTTPException(409, "You already reviewed this job")
    review = Review(job_id=job.id, rating=data.rating, comment=data.comment.strip())
    db.add(review)
    db.commit()
    db.refresh(review)
    return review_out(review)
