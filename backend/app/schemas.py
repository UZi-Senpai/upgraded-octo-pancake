from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_serializer, field_validator


class UtcModel(BaseModel):
    """SQLite drops timezone info; always send datetimes back as UTC ISO strings."""

    @field_serializer("*", when_used="json", check_fields=False)
    def _utc(self, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc).isoformat()
        if isinstance(v, datetime):
            return v.isoformat()
        return v


def _split_skills(v):
    if isinstance(v, str):
        v = v.split(",")
    return [s.strip() for s in (v or []) if s and s.strip()]


# ---------- auth ----------
class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    username: str = Field(min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_]+$")
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    role: Literal["developer", "client"]
    title: str = Field(default="", max_length=150)
    skills: list[str] = []
    hourly_rate: float = Field(default=0, ge=0, le=10000)

    _skills = field_validator("skills", mode="before")(_split_skills)


class LoginIn(BaseModel):
    login: str = Field(description="Email or username")
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- users / profiles ----------
class UserBrief(BaseModel):
    id: int
    name: str
    username: str
    avatar_url: str
    role: str


class ProfileOut(BaseModel):
    title: str
    skills: list[str]
    hourly_rate: float
    portfolio_url: str
    github_url: str


class UserOut(UtcModel):
    id: int
    name: str
    username: str
    email: str
    role: str
    bio: str
    avatar_url: str
    is_banned: bool
    created_at: datetime
    profile: ProfileOut | None = None


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    bio: str | None = Field(default=None, max_length=2000)
    avatar_url: str | None = Field(default=None, max_length=500)


class ProfileUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=150)
    skills: list[str] | None = None
    hourly_rate: float | None = Field(default=None, ge=0, le=10000)
    portfolio_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)

    @field_validator("skills", mode="before")
    @classmethod
    def _skills(cls, v):
        return None if v is None else _split_skills(v)


# ---------- reviews ----------
class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=2000)


class ReviewOut(UtcModel):
    id: int
    job_id: int
    rating: int
    comment: str
    created_at: datetime
    client: UserBrief
    job_title: str


# ---------- developers ----------
class DeveloperCard(BaseModel):
    id: int
    name: str
    username: str
    avatar_url: str
    bio: str
    title: str
    skills: list[str]
    hourly_rate: float
    avg_rating: float | None
    review_count: int
    completed_jobs: int


class DeveloperDetail(DeveloperCard, UtcModel):
    portfolio_url: str
    github_url: str
    created_at: datetime
    reviews: list[ReviewOut]


# ---------- jobs ----------
class JobCreate(BaseModel):
    developer_username: str
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    budget: float = Field(gt=0, le=1_000_000)


class StatusUpdate(BaseModel):
    status: Literal["accepted", "rejected", "completed", "cancelled"]


class JobOut(UtcModel):
    id: int
    title: str
    description: str
    budget: float
    status: str
    created_at: datetime
    updated_at: datetime
    client: UserBrief
    developer: UserBrief
    review: ReviewOut | None
    actions: list[str]
    can_review: bool


class MyJobsOut(BaseModel):
    as_client: list[JobOut]
    as_developer: list[JobOut]


# ---------- messages ----------
class MessageIn(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class MessageOut(UtcModel):
    id: int
    body: str
    created_at: datetime
    sender: UserBrief


# ---------- admin ----------
class AdminJobOut(UtcModel):
    id: int
    title: str
    budget: float
    status: str
    created_at: datetime
    client: UserBrief
    developer: UserBrief
    review: ReviewOut | None


class StatsOut(BaseModel):
    users: int
    developers: int
    clients: int
    banned: int
    jobs: int
    jobs_by_status: dict[str, int]
    reviews: int
    avg_rating: float | None
    messages: int
