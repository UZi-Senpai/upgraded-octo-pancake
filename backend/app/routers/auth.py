from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..models import DeveloperProfile, User
from ..security import create_token, get_current_user, hash_password, verify_password
from ..serializers import user_out

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=schemas.TokenOut, status_code=201)
def signup(data: schemas.SignupIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    username = data.username.lower()
    exists = db.scalar(select(User).where(or_(User.email == email, User.username == username)))
    if exists:
        field = "Email" if exists.email == email else "Username"
        raise HTTPException(status.HTTP_409_CONFLICT, f"{field} is already taken")

    user = User(
        name=data.name.strip(),
        username=username,
        email=email,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    if data.role == "developer":
        user.profile = DeveloperProfile(
            title=data.title.strip(), skills=", ".join(data.skills), hourly_rate=data.hourly_rate
        )
    db.add(user)
    db.commit()
    return schemas.TokenOut(access_token=create_token(user.id))


@router.post("/login", response_model=schemas.TokenOut)
def login(data: schemas.LoginIn, db: Session = Depends(get_db)):
    ident = data.login.strip().lower()
    user = db.scalar(select(User).where(or_(func.lower(User.email) == ident, User.username == ident)))
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email/username or password")
    if user.is_banned:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Your account has been banned")
    return schemas.TokenOut(access_token=create_token(user.id))


@router.get("/me", response_model=schemas.UserOut)
def me(user: User = Depends(get_current_user)):
    return user_out(user)
