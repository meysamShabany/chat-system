from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional
from .models import MessageType


# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_online: bool
    last_seen: datetime
    created_at: datetime
    
    class Config:
        from_attributes = True


# Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Message Schemas
class MessageCreate(BaseModel):
    content: Optional[str] = None
    message_type: MessageType = MessageType.TEXT


class MessageResponse(BaseModel):
    id: int
    sender_id: int
    sender: UserResponse
    message_type: MessageType
    content: Optional[str]
    file_url: Optional[str]
    file_name: Optional[str]
    file_size: Optional[int]
    created_at: datetime
    is_deleted: bool
    
    class Config:
        from_attributes = True


# WebSocket Schemas
class WSMessage(BaseModel):
    type: str  # "message", "user_status", "typing", "file"
    data: dict