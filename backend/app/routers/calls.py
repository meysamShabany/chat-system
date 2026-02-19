from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..schemas import (
    CallCreate, CallResponse, CallAction, 
    GroupCallCreate, GroupCallResponse, GroupCallParticipantResponse
)
from ..dependencies import get_current_user
from .. import models, crud
import uuid

router = APIRouter(prefix="/calls", tags=["Calls"])


# تماس خصوصی
@router.post("/", response_model=CallResponse)
async def start_call(
    call: CallCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """شروع تماس صوتی/تصویری خصوصی"""
    # بررسی وجود کاربر مقصد
    receiver = crud.get_user(db, call.receiver_id)
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
    
    # بررسی نبودن تماس فعال بین این دو کاربر
    active_call = db.query(models.Call).filter(
        models.Call.status.in_([models.CallStatus.INITIATED, models.CallStatus.RINGING, models.CallStatus.ONGOING]),
        models.Call.initiator_id.in_([current_user.id, call.receiver_id]),
        models.Call.receiver_id.in_([current_user.id, call.receiver_id])
    ).first()
    
    if active_call:
        raise HTTPException(status_code=400, detail="There is already an active call between you and this user")
    
    return crud.create_call(db, call, current_user.id)


@router.get("/{call_id}", response_model=CallResponse)
async def get_call_info(
    call_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت اطلاعات تماس"""
    call = crud.get_call(db, call_id)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    
    # بررسی دسترسی
    if call.initiator_id != current_user.id and call.receiver_id != current_user.id:
        raise HTTPException(status_code=403, detail="You don't have access to this call")
    
    return call


@router.post("/{call_id}/action")
async def call_action(
    call_id: int,
    action: CallAction,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """اقدام روی تماس (پذیرفتن، رد کردن، پایان)"""
    call = crud.get_call(db, call_id)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    
    # بررسی دسترسی
    if call.initiator_id != current_user.id and call.receiver_id != current_user.id:
        raise HTTPException(status_code=403, detail="You don't have access to this call")
    
    if action.action == "accept":
        if call.receiver_id != current_user.id:
            raise HTTPException(status_code=403, detail="Only receiver can accept the call")
        updated_call = crud.update_call_status(db, call_id, models.CallStatus.ONGOING)
    elif action.action == "reject":
        if call.receiver_id != current_user.id:
            raise HTTPException(status_code=403, detail="Only receiver can reject the call")
        updated_call = crud.update_call_status(db, call_id, models.CallStatus.MISSED)
    elif action.action == "end":
        updated_call = crud.update_call_status(db, call_id, models.CallStatus.ENDED)
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    return {"message": f"Call {action.action}ed successfully"}


@router.get("/history/private", response_model=List[CallResponse])
async def get_private_call_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت تاریخچه تماس‌های خصوصی"""
    calls = db.query(models.Call).filter(
        models.Call.status != models.CallStatus.INITIATED,
        models.Call.initiator_id == current_user.id
    ).order_by(models.Call.started_at.desc()).offset(skip).limit(limit).all()
    
    return calls


# تماس گروهی
@router.post("/group", response_model=GroupCallResponse)
async def start_group_call(
    group_call: GroupCallCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """شروع تماس گروهی"""
    # بررسی عضویت در گروه
    role = crud.check_user_group_role(db, group_call.group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    # بررسی نبودن تماس فعال در گروه
    active_call = crud.get_active_group_call(db, group_call.group_id)
    if active_call:
        raise HTTPException(status_code=400, detail="There is already an active call in this group")
    
    call_id = str(uuid.uuid4())
    return crud.create_group_call(db, group_call, current_user.id, call_id)


@router.get("/group/{group_call_id}", response_model=GroupCallResponse)
async def get_group_call_info(
    group_call_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت اطلاعات تماس گروهی"""
    group_call = crud.get_group_call(db, group_call_id)
    if not group_call:
        raise HTTPException(status_code=404, detail="Group call not found")
    
    # بررسی عضویت در گروه
    role = crud.check_user_group_role(db, group_call.group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    # تعداد شرکت‌کنندگان
    group_call.participants_count = len(group_call.participants) if group_call.participants else 0
    
    return group_call


@router.post("/group/{group_call_id}/join")
async def join_group_call(
    group_call_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """پیوستن به تماس گروهی"""
    group_call = crud.get_group_call(db, group_call_id)
    if not group_call:
        raise HTTPException(status_code=404, detail="Group call not found")
    
    # بررسی عضویت در گروه
    role = crud.check_user_group_role(db, group_call.group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    # بررسی فعال بودن تماس
    if group_call.status not in [models.CallStatus.INITIATED, models.CallStatus.RINGING, models.CallStatus.ONGOING]:
        raise HTTPException(status_code=400, detail="This call is not active")
    
    crud.add_group_call_participant(db, group_call_id, current_user.id)
    return {"message": "Joined call successfully"}


@router.post("/group/{group_call_id}/leave")
async def leave_group_call(
    group_call_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """ترک تماس گروهی"""
    crud.remove_group_call_participant(db, group_call_id, current_user.id)
    return {"message": "Left call successfully"}


@router.post("/group/{group_call_id}/end")
async def end_group_call(
    group_call_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """پایان تماس گروهی (فقط initiator)"""
    group_call = crud.get_group_call(db, group_call_id)
    if not group_call:
        raise HTTPException(status_code=404, detail="Group call not found")
    
    if group_call.initiator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only call initiator can end the call")
    
    crud.update_group_call_status(db, group_call_id, models.CallStatus.ENDED)
    return {"message": "Call ended successfully"}


@router.get("/group/{group_call_id}/participants", response_model=List[GroupCallParticipantResponse])
async def get_group_call_participants(
    group_call_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """دریافت لیست شرکت‌کنندگان در تماس گروهی"""
    group_call = crud.get_group_call(db, group_call_id)
    if not group_call:
        raise HTTPException(status_code=404, detail="Group call not found")
    
    # بررسی عضویت در گروه
    role = crud.check_user_group_role(db, group_call.group_id, current_user.id)
    if not role:
        raise HTTPException(status_code=403, detail="You are not a member of this group")
    
    return group_call.participants


@router.put("/group/participant/{participant_id}/mute")
async def mute_participant(
    participant_id: int,
    is_muted: bool,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """قطع/وصل صدا در تماس گروهی"""
    participant = db.query(models.GroupCallParticipant).filter(
        models.GroupCallParticipant.id == participant_id
    ).first()
    
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")
    
    if participant.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only mute/unmute yourself")
    
    crud.update_participant_status(db, participant_id, is_muted=is_muted)
    return {"message": f"Participant {'muted' if is_muted else 'unmuted'} successfully"}