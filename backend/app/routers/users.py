from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..schemas import UserResponse
from ..dependencies import get_current_user
from .. import models

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: models.User = Depends(get_current_user)):
    """
    دریافت اطلاعات کاربر فعلی
    """
    return current_user


@router.get("/", response_model=List[UserResponse])
async def get_all_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    دریافت لیست تمام کاربران
    """
    users = db.query(models.User).filter(models.User.is_active == True).all()
    return users