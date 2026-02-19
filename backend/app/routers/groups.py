from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from ..database import get_db
from ..schemas import (
    GroupCreate, GroupResponse, GroupUpdate, 
    AddGroupMember, GroupMemberResponse, GroupList
)
from ..dependencies import get_current_user
from .. import models, crud

router = APIRouter(prefix="/groups", tags=["Groups"])


@router.post("/", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
async def create_group(
    group: GroupCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """ایجاد گروه جدید"""
    return crud.create_group(db, group, current_user.id)


@router.get("/", response_model=List[GroupResponse])
async def get_my_groups(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت لیست گروه‌های کاربر"""
    groups = crud.get_groups(db, current_user.id, skip, limit)
    
    # اضافه کردن تعداد اعضا به هر گروه
    for group in groups:
        group.members_count = len(group.members) if group.members else 0
    
    return groups


@router.get("/{group_id}", response_model=GroupResponse)
async def get_group_info(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت اطلاعات گروه"""
    group = crud.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    # بررسی عضویت
    role = crud.check_user_group_role(db, group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    group.members_count = len(group.members) if group.members else 0
    return group


@router.put("/{group_id}", response_model=GroupResponse)
async def update_group(
    group_id: int,
    group_update: GroupUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """به‌روزرسانی اطلاعات گروه (فقط owner و admin)"""
    role = crud.check_user_group_role(db, group_id, current_user.id)
    if not role or role not in [models.GroupRole.OWNER, models.GroupRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Only owner and admins can update group")
    
    return crud.update_group(db, group_id, group_update)


@router.delete("/{group_id}")
async def delete_group(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """حذف گروه (فقط owner)"""
    group = crud.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    if group.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can delete group")
    
    crud.delete_group(db, group_id)
    return {"message": "Group deleted successfully"}


@router.post("/{group_id}/members")
async def add_member(
    group_id: int,
    member: AddGroupMember,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """افزودن عضو به گروه (فقط owner و admin)"""
    role = crud.check_user_group_role(db, group_id, current_user.id)
    if not role or role not in [models.GroupRole.OWNER, models.GroupRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Only owner and admins can add members")
    
    # بررسی وجود کاربر
    user = crud.get_user(db, member.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    crud.add_group_member(db, group_id, member.user_id, member.role)
    return {"message": "Member added successfully"}


@router.delete("/{group_id}/members/{user_id}")
async def remove_member(
    group_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """حذف عضو از گروه"""
    group = crud.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    role = crud.check_user_group_role(db, group_id, current_user.id)
    
    # خود کاربر می‌تواند خودش را حذف کند یا owner/admin می‌توانند دیگران را حذف کنند
    if user_id == current_user.id:
        # خروج از گروه
        crud.remove_group_member(db, group_id, user_id)
        return {"message": "Left group successfully"}
    elif role in [models.GroupRole.OWNER, models.GroupRole.ADMIN]:
        crud.remove_group_member(db, group_id, user_id)
        return {"message": "Member removed successfully"}
    else:
        raise HTTPException(status_code=403, detail="You don't have permission to remove members")


@router.get("/{group_id}/members", response_model=List[GroupMemberResponse])
async def get_group_members_list(
    group_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت لیست اعضای گروه"""
    role = crud.check_user_group_role(db, group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    # دریافت اعضا با نقش آنها
    result = db.execute(
        models.group_members.select().where(
            models.group_members.c.group_id == group_id
        ).offset(skip).limit(limit)
    ).fetchall()
    
    members = []
    for row in result:
        user = crud.get_user(db, row.user_id)
        if user:
            members.append({
                "user": user,
                "role": row.role,
                "joined_at": row.joined_at
            })
    
    return members


@router.put("/{group_id}/members/{user_id}/role")
async def update_member_role(
    group_id: int,
    user_id: int,
    new_role: models.GroupRole,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """تغییر نقش عضو گروه (فقط owner)"""
    group = crud.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    if group.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can change member roles")
    
    crud.update_member_role(db, group_id, user_id, new_role)
    return {"message": f"Member role updated to {new_role}"}