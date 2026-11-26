from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..models import User
from ..security import require_role
from ..serializers import user_out

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=list[schemas.UserOut])
def list_users(_admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    return [user_out(u) for u in db.scalars(select(User).order_by(User.id))]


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
