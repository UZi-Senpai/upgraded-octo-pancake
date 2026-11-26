"""Convert ORM objects into API response schemas."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import schemas
from .job_rules import allowed_actions
from .models import Job, Review, User


def skills_list(raw: str) -> list[str]:
    return [s.strip() for s in (raw or "").split(",") if s.strip()]


def user_brief(u: User) -> schemas.UserBrief:
    return schemas.UserBrief(id=u.id, name=u.name, username=u.username, avatar_url=u.avatar_url, role=u.role)


def user_out(u: User) -> schemas.UserOut:
    profile = None
    if u.profile is not None:
        p = u.profile
        profile = schemas.ProfileOut(
            title=p.title,
            skills=skills_list(p.skills),
            hourly_rate=p.hourly_rate,
            portfolio_url=p.portfolio_url,
            github_url=p.github_url,
        )
    return schemas.UserOut(
        id=u.id,
        name=u.name,
        username=u.username,
        email=u.email,
        role=u.role,
        bio=u.bio,
        avatar_url=u.avatar_url,
        is_banned=u.is_banned,
        created_at=u.created_at,
        profile=profile,
    )


def review_out(r: Review) -> schemas.ReviewOut:
    return schemas.ReviewOut(
        id=r.id,
        job_id=r.job_id,
        rating=r.rating,
        comment=r.comment,
        created_at=r.created_at,
        client=user_brief(r.job.client),
        job_title=r.job.title,
    )


def job_out(job: Job, viewer: User) -> schemas.JobOut:
    return schemas.JobOut(
        id=job.id,
        title=job.title,
        description=job.description,
        budget=job.budget,
        status=job.status,
        created_at=job.created_at,
        updated_at=job.updated_at,
        client=user_brief(job.client),
        developer=user_brief(job.developer),
        review=review_out(job.review) if job.review else None,
        actions=allowed_actions(job, viewer),
        can_review=job.status == "completed" and job.review is None and viewer.id == job.client_id,
    )


def rating_stats(db: Session, developer_ids: list[int]) -> dict[int, tuple[float | None, int]]:
    """developer_id -> (avg_rating, review_count)."""
    if not developer_ids:
        return {}
    rows = db.execute(
        select(Job.developer_id, func.avg(Review.rating), func.count(Review.id))
        .join(Review, Review.job_id == Job.id)
        .where(Job.developer_id.in_(developer_ids))
        .group_by(Job.developer_id)
    ).all()
    return {dev_id: (round(float(avg), 2), count) for dev_id, avg, count in rows}


def completed_counts(db: Session, developer_ids: list[int]) -> dict[int, int]:
    if not developer_ids:
        return {}
    rows = db.execute(
        select(Job.developer_id, func.count(Job.id))
        .where(Job.developer_id.in_(developer_ids), Job.status == "completed")
        .group_by(Job.developer_id)
    ).all()
    return dict(rows)


def developer_card(u: User, stats: tuple[float | None, int], completed: int) -> schemas.DeveloperCard:
    p = u.profile
    return schemas.DeveloperCard(
        id=u.id,
        name=u.name,
        username=u.username,
        avatar_url=u.avatar_url,
        bio=u.bio,
        title=p.title if p else "",
        skills=skills_list(p.skills) if p else [],
        hourly_rate=p.hourly_rate if p else 0,
        avg_rating=stats[0],
        review_count=stats[1],
        completed_jobs=completed,
    )
