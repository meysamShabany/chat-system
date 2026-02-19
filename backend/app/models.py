from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum, Table, CheckConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from .database import Base


class MessageType(str, enum.Enum):
    TEXT = "text"
    IMAGE = "image"
    FILE = "file"
    VOICE = "voice"
    VIDEO = "video"


class GroupRole(str, enum.Enum):
    OWNER = "owner"
    ADMIN = "admin"
    MEMBER = "member"


class CallStatus(str, enum.Enum):
    INITIATED = "initiated"
    RINGING = "ringing"
    ONGOING = "ongoing"
    ENDED = "ended"
    MISSED = "missed"


class CallType(str, enum.Enum):
    AUDIO = "audio"
    VIDEO = "video"


# جدول ارتباطی برای members گروه
group_members = Table(
    'group_members',
    Base.metadata,
    Column('group_id', Integer, ForeignKey('groups.id', ondelete='CASCADE'), primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('role', Enum(GroupRole), default=GroupRole.MEMBER),
    Column('joined_at', DateTime, default=datetime.utcnow)
)


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    profile_picture = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    is_online = Column(Boolean, default=False)
    last_seen = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    sent_messages = relationship("Message", foreign_keys="Message.sender_id", back_populates="sender")
    received_messages = relationship("Message", foreign_keys="Message.receiver_id", back_populates="receiver")
    owned_groups = relationship("Group", back_populates="owner")
    groups = relationship("Group", secondary=group_members, back_populates="members")
    calls_initiated = relationship("Call", foreign_keys="Call.initiator_id", back_populates="initiator")
    calls_received = relationship("Call", foreign_keys="Call.receiver_id", back_populates="receiver")
    group_calls = relationship("GroupCall", back_populates="initiator")
    group_call_participations = relationship("GroupCallParticipant", back_populates="user")


class Group(Base):
    __tablename__ = "groups"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    avatar = Column(String, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)
    
    # Relationships
    owner = relationship("User", back_populates="owned_groups")
    members = relationship("User", secondary=group_members, back_populates="groups")
    messages = relationship("Message", back_populates="group")
    calls = relationship("GroupCall", back_populates="group")


class Message(Base):
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # چت می‌تواند شخصی یا گروهی باشد
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # برای چت شخصی
    group_id = Column(Integer, ForeignKey("groups.id"), nullable=True)    # برای چت گروهی
    
    message_type = Column(Enum(MessageType), default=MessageType.TEXT)
    content = Column(Text, nullable=True)
    file_url = Column(String, nullable=True)
    file_name = Column(String, nullable=True)
    file_size = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_deleted = Column(Boolean, default=False)
    is_edited = Column(Boolean, default=False)
    reply_to_id = Column(Integer, ForeignKey("messages.id"), nullable=True)
    
    # Relationships
    sender = relationship("User", foreign_keys=[sender_id], back_populates="sent_messages")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="received_messages")
    group = relationship("Group", back_populates="messages")
    replies = relationship("Message", backref="parent_message", remote_side=[id])
    
    # برای اطمینان از اینکه پیام یا شخصی است یا گروهی
    __table_args__ = (
        CheckConstraint(
            '(receiver_id IS NOT NULL AND group_id IS NULL) OR (receiver_id IS NULL AND group_id IS NOT NULL)',
            name='check_message_recipient'
        ),
    )


class Call(Base):
    __tablename__ = "calls"
    
    id = Column(Integer, primary_key=True, index=True)
    initiator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    call_type = Column(Enum(CallType), default=CallType.AUDIO)
    status = Column(Enum(CallStatus), default=CallStatus.INITIATED)
    started_at = Column(DateTime, nullable=True)
    ended_at = Column(DateTime, nullable=True)
    duration = Column(Integer, nullable=True)  # به ثانیه
    
    # Relationships
    initiator = relationship("User", foreign_keys=[initiator_id], back_populates="calls_initiated")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="calls_received")


class GroupCall(Base):
    __tablename__ = "group_calls"
    
    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("groups.id"), nullable=False)
    initiator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    call_type = Column(Enum(CallType), default=CallType.AUDIO)
    status = Column(Enum(CallStatus), default=CallStatus.INITIATED)
    started_at = Column(DateTime, nullable=True)
    ended_at = Column(DateTime, nullable=True)
    call_id = Column(String, unique=True, nullable=False)  # برای اتصال به سرویس تماس
    
    # Relationships
    group = relationship("Group", back_populates="calls")
    initiator = relationship("User", back_populates="group_calls")
    participants = relationship("GroupCallParticipant", back_populates="group_call")


class GroupCallParticipant(Base):
    __tablename__ = "group_call_participants"
    
    id = Column(Integer, primary_key=True, index=True)
    group_call_id = Column(Integer, ForeignKey("group_calls.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    joined_at = Column(DateTime, nullable=True)
    left_at = Column(DateTime, nullable=True)
    is_muted = Column(Boolean, default=False)
    is_video_on = Column(Boolean, default=True)
    
    # Relationships
    group_call = relationship("GroupCall", back_populates="participants")
    user = relationship("User", back_populates="group_call_participations")