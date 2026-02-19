from pydantic import BaseModel, EmailStr, Field, validator
from datetime import datetime
from typing import Optional, List
from enum import Enum


# MessageType Enum برای استفاده در schemas
class MessageType(str, Enum):
    TEXT = "text"
    IMAGE = "image"
    FILE = "file"
    VOICE = "voice"
    VIDEO = "video"


class GroupRole(str, Enum):
    OWNER = "owner"
    ADMIN = "admin"
    MEMBER = "member"


class CallStatus(str, Enum):
    INITIATED = "initiated"
    RINGING = "ringing"
    ONGOING = "ongoing"
    ENDED = "ended"
    MISSED = "missed"


class CallType(str, Enum):
    AUDIO = "audio"
    VIDEO = "video"


# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    bio: Optional[str] = None
    profile_picture: Optional[str] = None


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


# Group Schemas
class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None
    avatar: Optional[str] = None


class GroupCreate(GroupBase):
    pass


class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    avatar: Optional[str] = None


class GroupMemberResponse(BaseModel):
    user: UserResponse
    role: GroupRole
    joined_at: datetime
    
    class Config:
        from_attributes = True


class GroupResponse(GroupBase):
    id: int
    owner_id: int
    created_at: datetime
    is_active: bool
    members_count: Optional[int] = 0
    members: Optional[List[GroupMemberResponse]] = []
    
    class Config:
        from_attributes = True


class GroupList(BaseModel):
    items: List[GroupResponse]
    total: int
    page: int
    pages: int


class AddGroupMember(BaseModel):
    user_id: int
    role: GroupRole = GroupRole.MEMBER


# Message Schemas
class MessageCreate(BaseModel):
    content: Optional[str] = None
    message_type: MessageType = MessageType.TEXT
    receiver_id: Optional[int] = None
    group_id: Optional[int] = None
    reply_to_id: Optional[int] = None
    
    @validator('content')
    def validate_content(cls, v, values):
        if values.get('message_type') == MessageType.TEXT and not v:
            raise ValueError('Content is required for text messages')
        return v
    
    @validator('receiver_id')
    def validate_recipient(cls, v, values):
        if v is not None and values.get('group_id') is not None:
            raise ValueError('Message cannot have both receiver and group')
        if v is None and values.get('group_id') is None:
            raise ValueError('Message must have either receiver or group')
        return v


class MessageResponse(BaseModel):
    id: int
    sender_id: int
    sender: UserResponse
    receiver_id: Optional[int]
    group_id: Optional[int]
    message_type: MessageType
    content: Optional[str]
    file_url: Optional[str]
    file_name: Optional[str]
    file_size: Optional[int]
    created_at: datetime
    is_deleted: bool
    is_edited: bool
    reply_to_id: Optional[int]
    
    class Config:
        from_attributes = True


class MessageList(BaseModel):
    items: List[MessageResponse]
    total: int
    page: int
    pages: int


# Call Schemas
class CallBase(BaseModel):
    receiver_id: int
    call_type: CallType = CallType.AUDIO


class CallCreate(CallBase):
    pass


class CallResponse(BaseModel):
    id: int
    initiator_id: int
    receiver_id: int
    call_type: CallType
    status: CallStatus
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    duration: Optional[int]
    initiator: UserResponse
    receiver: UserResponse
    
    class Config:
        from_attributes = True


class CallAction(BaseModel):
    action: str  # "accept", "reject", "end", "mute", "unmute"


class GroupCallBase(BaseModel):
    group_id: int
    call_type: CallType = CallType.AUDIO


class GroupCallCreate(GroupCallBase):
    pass


class GroupCallResponse(BaseModel):
    id: int
    group_id: int
    initiator_id: int
    call_type: CallType
    status: CallStatus
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    call_id: str
    group: GroupResponse
    initiator: UserResponse
    participants_count: Optional[int] = 0
    
    class Config:
        from_attributes = True


class GroupCallParticipantResponse(BaseModel):
    id: int
    user_id: int
    user: UserResponse
    joined_at: Optional[datetime]
    is_muted: bool
    is_video_on: bool
    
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


# WebSocket Schemas
class WSMessage(BaseModel):
    type: str  # "message", "user_status", "typing", "file", "call", "group_call"
    data: dict


class WSCallData(BaseModel):
    call_id: int
    call_type: str
    initiator_id: int
    receiver_id: Optional[int]
    group_id: Optional[int]
    action: str  # "offer", "answer", "ice-candidate", "end", "mute", "unmute"
    payload: Optional[dict]