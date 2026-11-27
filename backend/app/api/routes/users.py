from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.schemas.users import UserRead

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/demo", response_model=list[UserRead])
def list_demo_users(db: Session = Depends(get_db)) -> list[UserRead]:
    users = db.scalars(select(User).order_by(User.display_name)).all()
    return [UserRead.model_validate(user) for user in users]
