from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..models import DeveloperProfile, User
from ..security import get_current_user, require_role
from ..serializers import user_out

router = APIRouter(tags=["profile"])


@router.put("/users/me", response_model=schemas.UserOut)
def update_me(data: schemas.UserUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(user, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    return user_out(user)


@router.put("/developers/me", response_model=schemas.UserOut)
def update_my_profile(
    data: schemas.ProfileUpdate,
    user: User = Depends(require_role("developer")),
    db: Session = Depends(get_db),
):
    if user.profile is None:
        user.profile = DeveloperProfile()
    values = data.model_dump(exclude_none=True)
    if "skills" in values:
        values["skills"] = ", ".join(values["skills"])
    for field, value in values.items():
        setattr(user.profile, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    return user_out(user)
