from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from datetime import datetime
from . import models, schemas
from .auth import get_password_hash
from typing import Optional, List


# User CRUD
def get_user(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()


def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()


def get_users(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.User).offset(skip).limit(limit).all()


def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        bio=user.bio,
        profile_picture=user.profile_picture
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def update_user_status(db: Session, user_id: int, is_online: bool):
    user = get_user(db, user_id)
    if user:
        user.is_online = is_online
        user.last_seen = datetime.utcnow()
        db.commit()
        db.refresh(user)
    return user


# Group CRUD
def create_group(db: Session, group: schemas.GroupCreate, owner_id: int):
    db_group = models.Group(
        **group.dict(),
        owner_id=owner_id
    )
    db.add(db_group)
    db.commit()
    db.refresh(db_group)
    
    # Add owner as member with OWNER role
    add_group_member(db, db_group.id, owner_id, models.GroupRole.OWNER)
    
    return db_group


def get_group(db: Session, group_id: int):
    return db.query(models.Group).filter(models.Group.id == group_id).first()


def get_groups(db: Session, user_id: int, skip: int = 0, limit: int = 100):
    return db.query(models.Group).join(
        models.group_members
    ).filter(
        models.group_members.c.user_id == user_id
    ).offset(skip).limit(limit).all()


def update_group(db: Session, group_id: int, group_update: schemas.GroupUpdate):
    db_group = get_group(db, group_id)
    if db_group:
        for key, value in group_update.dict(exclude_unset=True).items():
            setattr(db_group, key, value)
        db.commit()
        db.refresh(db_group)
    return db_group


def delete_group(db: Session, group_id: int):
    db_group = get_group(db, group_id)
    if db_group:
        db.delete(db_group)
        db.commit()
    return db_group


def add_group_member(db: Session, group_id: int, user_id: int, role: models.GroupRole = models.GroupRole.MEMBER):
    # Check if already member
    existing = db.execute(
        models.group_members.select().where(
            and_(
                models.group_members.c.group_id == group_id,
                models.group_members.c.user_id == user_id
            )
        )
    ).first()
    
    if not existing:
        db.execute(
            models.group_members.insert().values(
                group_id=group_id,
                user_id=user_id,
                role=role
            )
        )
        db.commit()
    return True


def remove_group_member(db: Session, group_id: int, user_id: int):
    db.execute(
        models.group_members.delete().where(
            and_(
                models.group_members.c.group_id == group_id,
                models.group_members.c.user_id == user_id
            )
        )
    )
    db.commit()
    return True


def update_member_role(db: Session, group_id: int, user_id: int, role: models.GroupRole):
    db.execute(
        models.group_members.update().where(
            and_(
                models.group_members.c.group_id == group_id,
                models.group_members.c.user_id == user_id
            )
        ).values(role=role)
    )
    db.commit()
    return True


def get_group_members(db: Session, group_id: int):
    return db.query(models.User).join(
        models.group_members
    ).filter(
        models.group_members.c.group_id == group_id
    ).all()


def check_user_group_role(db: Session, group_id: int, user_id: int) -> Optional[models.GroupRole]:
    result = db.execute(
        models.group_members.select().where(
            and_(
                models.group_members.c.group_id == group_id,
                models.group_members.c.user_id == user_id
            )
        )
    ).first()
    
    return result.role if result else None


# Message CRUD
def create_message(db: Session, message: schemas.MessageCreate, sender_id: int):
    db_message = models.Message(
        **message.dict(),
        sender_id=sender_id
    )
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    return db_message


def get_messages(db: Session, user_id: int, other_user_id: Optional[int] = None, 
                 group_id: Optional[int] = None, skip: int = 0, limit: int = 50):
    query = db.query(models.Message).filter(models.Message.is_deleted == False)
    
    if group_id:
        # Group messages
        query = query.filter(models.Message.group_id == group_id)
    elif other_user_id:
        # Private messages between two users
        query = query.filter(
            or_(
                and_(
                    models.Message.sender_id == user_id,
                    models.Message.receiver_id == other_user_id
                ),
                and_(
                    models.Message.sender_id == other_user_id,
                    models.Message.receiver_id == user_id
                )
            )
        )
    
    return query.order_by(models.Message.created_at.desc()).offset(skip).limit(limit).all()


def delete_message(db: Session, message_id: int, user_id: int):
    message = db.query(models.Message).filter(
        models.Message.id == message_id,
        models.Message.sender_id == user_id
    ).first()
    
    if message:
        message.is_deleted = True
        db.commit()
        db.refresh(message)
    return message


# Call CRUD
def create_call(db: Session, call: schemas.CallCreate, initiator_id: int):
    db_call = models.Call(
        **call.dict(),
        initiator_id=initiator_id,
        status=models.CallStatus.INITIATED
    )
    db.add(db_call)
    db.commit()
    db.refresh(db_call)
    return db_call


def get_call(db: Session, call_id: int):
    return db.query(models.Call).filter(models.Call.id == call_id).first()


def update_call_status(db: Session, call_id: int, status: models.CallStatus):
    call = get_call(db, call_id)
    if call:
        call.status = status
        if status == models.CallStatus.ONGOING:
            call.started_at = datetime.utcnow()
        elif status in [models.CallStatus.ENDED, models.CallStatus.MISSED]:
            call.ended_at = datetime.utcnow()
            if call.started_at:
                call.duration = int((call.ended_at - call.started_at).total_seconds())
        db.commit()
        db.refresh(call)
    return call


def get_user_calls(db: Session, user_id: int, skip: int = 0, limit: int = 50):
    return db.query(models.Call).filter(
        or_(
            models.Call.initiator_id == user_id,
            models.Call.receiver_id == user_id
        )
    ).order_by(models.Call.started_at.desc()).offset(skip).limit(limit).all()


# Group Call CRUD
def create_group_call(db: Session, group_call: schemas.GroupCallCreate, initiator_id: int, call_id: str):
    db_group_call = models.GroupCall(
        **group_call.dict(),
        initiator_id=initiator_id,
        call_id=call_id,
        status=models.CallStatus.INITIATED
    )
    db.add(db_group_call)
    db.commit()
    db.refresh(db_group_call)
    
    # Add initiator as participant
    add_group_call_participant(db, db_group_call.id, initiator_id)
    
    return db_group_call


def get_group_call(db: Session, group_call_id: int):
    return db.query(models.GroupCall).filter(models.GroupCall.id == group_call_id).first()


def get_active_group_call(db: Session, group_id: int):
    return db.query(models.GroupCall).filter(
        models.GroupCall.group_id == group_id,
        models.GroupCall.status.in_([models.CallStatus.INITIATED, models.CallStatus.RINGING, models.CallStatus.ONGOING])
    ).first()


def update_group_call_status(db: Session, group_call_id: int, status: models.CallStatus):
    group_call = get_group_call(db, group_call_id)
    if group_call:
        group_call.status = status
        if status == models.CallStatus.ONGOING:
            group_call.started_at = datetime.utcnow()
        elif status == models.CallStatus.ENDED:
            group_call.ended_at = datetime.utcnow()
        db.commit()
        db.refresh(group_call)
    return group_call


def add_group_call_participant(db: Session, group_call_id: int, user_id: int):
    participant = models.GroupCallParticipant(
        group_call_id=group_call_id,
        user_id=user_id,
        joined_at=datetime.utcnow()
    )
    db.add(participant)
    db.commit()
    db.refresh(participant)
    return participant


def remove_group_call_participant(db: Session, group_call_id: int, user_id: int):
    participant = db.query(models.GroupCallParticipant).filter(
        models.GroupCallParticipant.group_call_id == group_call_id,
        models.GroupCallParticipant.user_id == user_id
    ).first()
    
    if participant:
        participant.left_at = datetime.utcnow()
        db.commit()
    return participant


def update_participant_status(db: Session, participant_id: int, is_muted: bool = None, is_video_on: bool = None):
    participant = db.query(models.GroupCallParticipant).filter(
        models.GroupCallParticipant.id == participant_id
    ).first()
    
    if participant:
        if is_muted is not None:
            participant.is_muted = is_muted
        if is_video_on is not None:
            participant.is_video_on = is_video_on
        db.commit()
        db.refresh(participant)
    return participant