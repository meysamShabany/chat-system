from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from ..database import get_db
from ..schemas import MessageResponse, MessageCreate
from ..dependencies import get_current_user
from ..utils.file_handler import save_upload_file
from .. import models


router = APIRouter(prefix="/messages", tags=["Messages"])


@router.get("/", response_model=List[MessageResponse])
async def get_messages(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    messages = (
        db.query(models.Message)
        .filter(models.Message.is_deleted == False)
        .order_by(desc(models.Message.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )
    
    return messages[::-1]


@router.post("/", response_model=MessageResponse)
async def send_text_message(
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    new_message = models.Message(
        sender_id=current_user.id,
        message_type=models.MessageType.TEXT,
        content=message.content
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message


@router.post("/upload-image", response_model=MessageResponse)
async def upload_image(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    file_info = await save_upload_file(file, "image")
    
    new_message = models.Message(
        sender_id=current_user.id,
        message_type=models.MessageType.IMAGE,
        content=caption,
        file_url="https://chat.plnd.ir/api/uploads/" + file_info["file_url"] ,
        file_name=file_info["file_name"],
        file_size=file_info["file_size"]
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message


@router.post("/upload-file", response_model=MessageResponse)
async def upload_file(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    file_info = await save_upload_file(file, "file")
    
    new_message = models.Message(
        sender_id=current_user.id,
        message_type=models.MessageType.FILE,
        content=caption,
        file_url=file_info["file_url"],
        file_name=file_info["file_name"],
        file_size=file_info["file_size"]
    )
    
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message


@router.delete("/{message_id}")
async def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    message = db.query(models.Message).filter(models.Message.id == message_id).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    if message.sender_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this message")
    
    message.is_deleted = True
    db.commit()
    
    return {"message": "Message deleted successfully"}

@router.delete("/all/{message_id}")
def delete_all_message(
    message_id : int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    messages = db.query(models.Message).all()
    for message in messages:
        db.delete(message)
        # message.is_deleted = True
    
    db.commit()
    return {"messages":"all message deleted!"}