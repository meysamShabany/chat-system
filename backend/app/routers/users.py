from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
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
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    دریافت لیست تمام کاربران فعال
    """
    users = db.query(models.User).filter(
        models.User.is_active == True,
        models.User.id != current_user.id
    ).offset(skip).limit(limit).all()
    return users


@router.get("/search", response_model=List[UserResponse])
async def search_users(
    q: str = Query(..., min_length=1),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """جستجوی کاربران بر اساس نام یا ایمیل"""
    users = db.query(models.User).filter(
        models.User.is_active == True,
        models.User.id != current_user.id,
        or_(
            models.User.full_name.ilike(f"%{q}%"),
            models.User.email.ilike(f"%{q}%")
        )
    ).offset(skip).limit(limit).all()
    return users


@router.get("/{user_id}", response_model=UserResponse)
async def get_user_by_id(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت اطلاعات یک کاربر با آیدی"""
    user = db.query(models.User).filter(
        models.User.id == user_id,
        models.User.is_active == True
    ).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user


@router.get("/{user_id}/status")
async def get_user_status(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت وضعیت آنلاین بودن کاربر"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "user_id": user.id,
        "is_online": user.is_online,
        "last_seen": user.last_seen
    }