from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from .. import schemas
from ..database import get_db
from ..models import DeveloperProfile, Job, User
from ..serializers import completed_counts, developer_card, rating_stats, review_out

router = APIRouter(prefix="/developers", tags=["developers"])


@router.get("", response_model=list[schemas.DeveloperCard])
def list_developers(
    q: str = "",
    skill: str = "",
    max_rate: float | None = Query(default=None, ge=0),
    sort: Literal["rating", "rate_low", "rate_high", "newest"] = "rating",
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = (
        select(User)
        .join(DeveloperProfile, DeveloperProfile.user_id == User.id)
        .where(User.role == "developer", User.is_banned.is_(False))
        .options(selectinload(User.profile))
    )
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                User.name.ilike(like),
                User.username.ilike(like),
                DeveloperProfile.title.ilike(like),
                DeveloperProfile.skills.ilike(like),
                User.bio.ilike(like),
            )
        )
    if skill.strip():
        stmt = stmt.where(DeveloperProfile.skills.ilike(f"%{skill.strip()}%"))
    if max_rate is not None:
        stmt = stmt.where(DeveloperProfile.hourly_rate <= max_rate)

    devs = list(db.scalars(stmt))
    ids = [d.id for d in devs]
    stats = rating_stats(db, ids)
    done = completed_counts(db, ids)
    cards = [developer_card(d, stats.get(d.id, (None, 0)), done.get(d.id, 0)) for d in devs]

    if sort == "rating":
        cards.sort(key=lambda c: (c.avg_rating or 0, c.review_count), reverse=True)
    elif sort == "rate_low":
        cards.sort(key=lambda c: c.hourly_rate)
    elif sort == "rate_high":
        cards.sort(key=lambda c: c.hourly_rate, reverse=True)
    else:
        cards.sort(key=lambda c: c.id, reverse=True)
    return cards[:limit]


@router.get("/{username}", response_model=schemas.DeveloperDetail)
def get_developer(username: str, db: Session = Depends(get_db)):
    dev = db.scalar(
        select(User)
        .where(User.username == username.lower(), User.role == "developer", User.is_banned.is_(False))
        .options(selectinload(User.profile))
    )
    if dev is None:
        raise HTTPException(404, "Developer not found")

    card = developer_card(
        dev, rating_stats(db, [dev.id]).get(dev.id, (None, 0)), completed_counts(db, [dev.id]).get(dev.id, 0)
    )
    jobs = db.scalars(
        select(Job)
        .where(Job.developer_id == dev.id, Job.review.has())
        .options(selectinload(Job.review), selectinload(Job.client))
        .order_by(Job.updated_at.desc())
    )
    reviews = [review_out(j.review) for j in jobs]
    p = dev.profile
    return schemas.DeveloperDetail(
        **card.model_dump(),
        portfolio_url=p.portfolio_url if p else "",
        github_url=p.github_url if p else "",
        created_at=dev.created_at,
        reviews=reviews,
    )
