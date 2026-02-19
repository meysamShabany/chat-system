from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, and_, or_
from typing import List, Optional
from ..database import get_db
from ..schemas import MessageResponse, MessageCreate, MessageList
from ..dependencies import get_current_user
from ..utils.file_handler import save_upload_file
from .. import models, crud

router = APIRouter(prefix="/messages", tags=["Messages"])


@router.get("/private/{user_id}", response_model=List[MessageResponse])
async def get_private_messages(
    user_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """گرفتن پیام‌های خصوصی بین دو کاربر"""
    messages = db.query(models.Message).filter(
        models.Message.is_deleted == False,
        or_(
            and_(
                models.Message.sender_id == current_user.id,
                models.Message.receiver_id == user_id
            ),
            and_(
                models.Message.sender_id == user_id,
                models.Message.receiver_id == current_user.id
            )
        )
    ).order_by(desc(models.Message.created_at)).offset(skip).limit(limit).all()
    
    return messages[::-1]  # برگرداندن به ترتیب صعودی


@router.get("/group/{group_id}", response_model=List[MessageResponse])
async def get_group_messages(
    group_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """گرفتن پیام‌های گروهی"""
    # بررسی عضویت کاربر در گروه
    role = crud.check_user_group_role(db, group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    messages = db.query(models.Message).filter(
        models.Message.is_deleted == False,
        models.Message.group_id == group_id
    ).order_by(desc(models.Message.created_at)).offset(skip).limit(limit).all()
    
    return messages[::-1]


@router.post("/", response_model=MessageResponse)
async def send_message(
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """ارسال پیام (خصوصی یا گروهی)"""
    # بررسی اعتبار receiver_id یا group_id
    if message.receiver_id:
        # بررسی وجود کاربر مقصد
        receiver = db.query(models.User).filter(models.User.id == message.receiver_id).first()
        if not receiver:
            raise HTTPException(status_code=404, detail="Receiver not found")
        
        # بررسی اینکه کاربر مقصد مسدود نکرده باشد (اختیاری)
        
    elif message.group_id:
        # بررسی عضویت در گروه
        role = crud.check_user_group_role(db, message.group_id, current_user.id)
        if not role:
            raise HTTPException(status_code=403, detail="You are not a member of this group")
    else:
        raise HTTPException(status_code=400, detail="Either receiver_id or group_id is required")
    
    # ایجاد پیام
    new_message = models.Message(
        sender_id=current_user.id,
        receiver_id=message.receiver_id,
        group_id=message.group_id,
        message_type=message.message_type,
        content=message.content,
        reply_to_id=message.reply_to_id
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message


@router.post("/upload-image", response_model=MessageResponse)
async def upload_image(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    receiver_id: Optional[int] = Form(None),
    group_id: Optional[int] = Form(None),
    reply_to_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """آپلود تصویر و ارسال به عنوان پیام"""
    # بررسی اعتبار receiver_id یا group_id
    if not receiver_id and not group_id:
        raise HTTPException(status_code=400, detail="Either receiver_id or group_id is required")
    
    if receiver_id and group_id:
        raise HTTPException(status_code=400, detail="Message cannot have both receiver and group")
    
    if receiver_id:
        receiver = db.query(models.User).filter(models.User.id == receiver_id).first()
        if not receiver:
            raise HTTPException(status_code=404, detail="Receiver not found")
    elif group_id:
        role = crud.check_user_group_role(db, group_id, current_user.id)
        if not role:
            raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    # آپلود فایل
    file_info = await save_upload_file(file, "image")
    
    # ایجاد پیام
    new_message = models.Message(
        sender_id=current_user.id,
        receiver_id=receiver_id,
        group_id=group_id,
        message_type=models.MessageType.IMAGE,
        content=caption,
        file_url=file_info["file_url"],
        file_name=file_info["file_name"],
        file_size=file_info["file_size"],
        reply_to_id=reply_to_id
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message


@router.post("/upload-file", response_model=MessageResponse)
async def upload_file(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    receiver_id: Optional[int] = Form(None),
    group_id: Optional[int] = Form(None),
    reply_to_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """آپلود فایل و ارسال به عنوان پیام"""
    # بررسی اعتبار receiver_id یا group_id
    if not receiver_id and not group_id:
        raise HTTPException(status_code=400, detail="Either receiver_id or group_id is required")
    
    if receiver_id and group_id:
        raise HTTPException(status_code=400, detail="Message cannot have both receiver and group")
    
    if receiver_id:
        receiver = db.query(models.User).filter(models.User.id == receiver_id).first()
        if not receiver:
            raise HTTPException(status_code=404, detail="Receiver not found")
    elif group_id:
        role = crud.check_user_group_role(db, group_id, current_user.id)
        if not role:
            raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    # آپلود فایل
    file_info = await save_upload_file(file, "file")
    
    # ایجاد پیام
    new_message = models.Message(
        sender_id=current_user.id,
        receiver_id=receiver_id,
        group_id=group_id,
        message_type=models.MessageType.FILE,
        content=caption,
        file_url=file_info["file_url"],
        file_name=file_info["file_name"],
        file_size=file_info["file_size"],
        reply_to_id=reply_to_id
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message


@router.put("/{message_id}")
async def edit_message(
    message_id: int,
    new_content: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """ویرایش پیام"""
    message = db.query(models.Message).filter(
        models.Message.id == message_id,
        models.Message.sender_id == current_user.id,
        models.Message.is_deleted == False
    ).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found or you don't have permission")
    
    message.content = new_content
    message.is_edited = True
    db.commit()
    
    return {"message": "Message edited successfully"}


@router.delete("/{message_id}")
async def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """حذف پیام (soft delete)"""
    message = db.query(models.Message).filter(
        models.Message.id == message_id,
        models.Message.sender_id == current_user.id
    ).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found or you don't have permission")
    
    message.is_deleted = True
    db.commit()
    
    return {"message": "Message deleted successfully"}


@router.get("/search/")
async def search_messages(
    q: str,
    group_id: Optional[int] = None,
    user_id: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """جستجو در پیام‌ها"""
    query = db.query(models.Message).filter(
        models.Message.is_deleted == False,
        models.Message.content.ilike(f"%{q}%")
    )
    
    if group_id:
        # بررسی عضویت در گروه
        role = crud.check_user_group_role(db, group_id, current_user.id)
        if not role:
            raise HTTPException(status_code=403, detail="You are not a member of this group")
        query = query.filter(models.Message.group_id == group_id)
    
    if user_id:
        query = query.filter(
            or_(
                and_(
                    models.Message.sender_id == current_user.id,
                    models.Message.receiver_id == user_id
                ),
                and_(
                    models.Message.sender_id == user_id,
                    models.Message.receiver_id == current_user.id
                )
            )
        )
    
    messages = query.order_by(desc(models.Message.created_at)).offset(skip).limit(limit).all()
    
    return messages