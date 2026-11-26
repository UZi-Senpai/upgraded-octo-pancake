from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..models import Job, Message, Review, User
from ..security import require_role
from ..serializers import review_out, user_brief, user_out

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_role("admin"))])


@router.get("/stats", response_model=schemas.StatsOut)
def stats(db: Session = Depends(get_db)):
    role_counts = dict(db.execute(select(User.role, func.count()).group_by(User.role)).all())
    by_status = dict(db.execute(select(Job.status, func.count()).group_by(Job.status)).all())
    avg = db.scalar(select(func.avg(Review.rating)))
    return schemas.StatsOut(
        users=sum(role_counts.values()),
        developers=role_counts.get("developer", 0),
        clients=role_counts.get("client", 0),
        banned=db.scalar(select(func.count()).where(User.is_banned.is_(True))) or 0,
        jobs=sum(by_status.values()),
        jobs_by_status=by_status,
        reviews=db.scalar(select(func.count(Review.id))) or 0,
        avg_rating=round(float(avg), 2) if avg is not None else None,
        messages=db.scalar(select(func.count(Message.id))) or 0,
    )


@router.get("/users", response_model=list[schemas.UserOut])
def list_users(q: str = "", db: Session = Depends(get_db)):
    stmt = select(User).order_by(User.id.desc())
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(User.name.ilike(like) | User.username.ilike(like) | User.email.ilike(like))
    return [user_out(u) for u in db.scalars(stmt)]


@router.patch("/users/{user_id}/ban", response_model=schemas.UserOut)
def toggle_ban(user_id: int, admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "User not found")
    if user.id == admin.id or user.role == "admin":
        raise HTTPException(400, "Admins cannot be banned")
    user.is_banned = not user.is_banned
    db.commit()
    return user_out(user)


@router.get("/jobs", response_model=list[schemas.AdminJobOut])
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.scalars(select(Job).order_by(Job.id.desc()))
    return [
        schemas.AdminJobOut(
            id=j.id,
            title=j.title,
            budget=j.budget,
            status=j.status,
            created_at=j.created_at,
            client=user_brief(j.client),
            developer=user_brief(j.developer),
            review=review_out(j.review) if j.review else None,
        )
        for j in jobs
    ]


@router.delete("/reviews/{review_id}", status_code=204)
def delete_review(review_id: int, db: Session = Depends(get_db)):
    review = db.get(Review, review_id)
    if review is None:
        raise HTTPException(404, "Review not found")
    db.delete(review)
    db.commit()
