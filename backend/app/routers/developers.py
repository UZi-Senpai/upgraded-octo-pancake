from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from .. import schemas
from ..database import get_db
from ..models import DeveloperProfile, Job, User
from ..serializers import completed_counts, developer_card, rating_stats, review_out

router = APIRouter(prefix="/developers", tags=["developers"])


@router.get("", response_model=list[schemas.DeveloperCard])
def list_developers(q: str = "", db: Session = Depends(get_db)):
    """List developers, best rated first. `q` searches name, username, title, skills and bio."""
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

    devs = list(db.scalars(stmt))
    ids = [d.id for d in devs]
    stats = rating_stats(db, ids)
    done = completed_counts(db, ids)
    cards = [developer_card(d, stats.get(d.id, (None, 0)), done.get(d.id, 0)) for d in devs]
    cards.sort(key=lambda c: (c.avg_rating or 0, c.review_count), reverse=True)
    return cards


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
    p = dev.profile
    return schemas.DeveloperDetail(
        **card.model_dump(),
        portfolio_url=p.portfolio_url if p else "",
        github_url=p.github_url if p else "",
        created_at=dev.created_at,
        reviews=[review_out(j.review) for j in jobs],
    )
