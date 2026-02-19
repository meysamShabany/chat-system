from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from typing import Dict, Set
from datetime import datetime
import json
from ..database import get_db
from ..auth import decode_token
from .. import models, crud
from ..schemas import MessageCreate

router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, WebSocket] = {}  # user_id -> websocket
        self.group_connections: Dict[int, Set[int]] = {}  # group_id -> set of user_ids
    
    async def connect(self, websocket: WebSocket, user_id: int, db: Session):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        
        # به‌روزرسانی وضعیت کاربر
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            user.is_online = True
            user.last_seen = datetime.utcnow()
            db.commit()
        
        # اطلاع به دیگران
        await self.broadcast_user_status(user_id, True, db)
    
    def disconnect(self, user_id: int, db: Session):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        
        # حذف از تمام گروه‌ها
        for group_id in list(self.group_connections.keys()):
            if user_id in self.group_connections[group_id]:
                self.group_connections[group_id].remove(user_id)
        
        # به‌روزرسانی وضعیت کاربر
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            user.is_online = False
            user.last_seen = datetime.utcnow()
            db.commit()
        
        # اطلاع به دیگران
        import asyncio
        asyncio.create_task(self.broadcast_user_status(user_id, False, db))
    
    async def connect_to_group(self, user_id: int, group_id: int):
        if group_id not in self.group_connections:
            self.group_connections[group_id] = set()
        self.group_connections[group_id].add(user_id)
    
    def disconnect_from_group(self, user_id: int, group_id: int):
        if group_id in self.group_connections and user_id in self.group_connections[group_id]:
            self.group_connections[group_id].remove(user_id)
    
    async def send_personal_message(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(message)
            except:
                pass
    
    async def send_to_group(self, message: dict, group_id: int, exclude_user: int = None):
        if group_id in self.group_connections:
            for user_id in self.group_connections[group_id]:
                if user_id != exclude_user and user_id in self.active_connections:
                    try:
                        await self.active_connections[user_id].send_json(message)
                    except:
                        pass
    
    async def broadcast(self, message: dict, exclude_user: int = None):
        for user_id, connection in self.active_connections.items():
            if user_id != exclude_user:
                try:
                    await connection.send_json(message)
                except:
                    pass
    
    async def broadcast_user_status(self, user_id: int, is_online: bool, db: Session):
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            status_message = {
                "type": "user_status",
                "data": {
                    "user_id": user_id,
                    "email": user.email,
                    "full_name": user.full_name,
                    "is_online": is_online,
                    "last_seen": user.last_seen.isoformat() if user.last_seen else None
                }
            }
            await self.broadcast(status_message)


manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
    db: Session = Depends(get_db)
):
    # احراز هویت
    payload = decode_token(token)
    if not payload:
        await websocket.close(code=1008)
        return
    
    email = payload.get("sub")
    user = db.query(models.User).filter(models.User.email == email).first()
    
    if not user or not user.is_active:
        await websocket.close(code=1008)
        return
    
    # اتصال کاربر
    await manager.connect(websocket, user.id, db)
    
    try:
        while True:
            data = await websocket.receive_json()
            message_type = data.get("type")
            
            if message_type == "join_groups":
                # کاربر به گروه‌های خود متصل می‌شود
                groups = crud.get_groups(db, user.id)
                for group in groups:
                    await manager.connect_to_group(user.id, group.id)
                
                await manager.send_personal_message({
                    "type": "groups_joined",
                    "data": {"groups": [g.id for g in groups]}
                }, user.id)
            
            elif message_type == "message":
                # ارسال پیام جدید
                receiver_id = data.get("receiver_id")
                group_id = data.get("group_id")
                content = data.get("content")
                message_type_enum = data.get("message_type", "text")
                
                if receiver_id:
                    # پیام خصوصی
                    message_data = {
                        "type": "new_message",
                        "data": {
                            "id": None,  # بعداً از دیتابیس گرفته می‌شود
                            "sender_id": user.id,
                            "sender": {
                                "id": user.id,
                                "full_name": user.full_name,
                                "email": user.email,
                                "is_online": user.is_online
                            },
                            "receiver_id": receiver_id,
                            "content": content,
                            "message_type": message_type_enum,
                            "created_at": datetime.utcnow().isoformat()
                        }
                    }
                    
                    # ذخیره در دیتابیس
                    new_message = crud.create_message(
                        db,
                        MessageCreate(
                            content=content,
                            message_type=message_type_enum,
                            receiver_id=receiver_id
                        ),
                        user.id
                    )
                    message_data["data"]["id"] = new_message.id
                    
                    # ارسال به گیرنده
                    await manager.send_personal_message(message_data, receiver_id)
                    # ارسال به فرستنده برای تأیید
                    await manager.send_personal_message(message_data, user.id)
                
                elif group_id:
                    # پیام گروهی
                    message_data = {
                        "type": "new_group_message",
                        "data": {
                            "id": None,
                            "sender_id": user.id,
                            "sender": {
                                "id": user.id,
                                "full_name": user.full_name,
                                "email": user.email,
                                "is_online": user.is_online
                            },
                            "group_id": group_id,
                            "content": content,
                            "message_type": message_type_enum,
                            "created_at": datetime.utcnow().isoformat()
                        }
                    }
                    
                    # ذخیره در دیتابیس
                    new_message = crud.create_message(
                        db,
                        MessageCreate(
                            content=content,
                            message_type=message_type_enum,
                            group_id=group_id
                        ),
                        user.id
                    )
                    message_data["data"]["id"] = new_message.id
                    
                    # ارسال به همه اعضای گروه
                    await manager.send_to_group(message_data, group_id)
            
            elif message_type == "typing":
                # وضعیت تایپ کردن
                receiver_id = data.get("receiver_id")
                group_id = data.get("group_id")
                is_typing = data.get("is_typing", False)
                
                typing_data = {
                    "type": "typing",
                    "data": {
                        "user_id": user.id,
                        "full_name": user.full_name,
                        "is_typing": is_typing
                    }
                }
                
                if receiver_id:
                    await manager.send_personal_message(typing_data, receiver_id)
                elif group_id:
                    await manager.send_to_group(typing_data, group_id, exclude_user=user.id)
            
            elif message_type == "call_signal":
                # سیگنال‌های WebRTC برای تماس
                target_id = data.get("target_id")
                group_id = data.get("group_id")
                signal_data = data.get("signal")
                call_id = data.get("call_id")
                
                signal_message = {
                    "type": "call_signal",
                    "data": {
                        "from_user_id": user.id,
                        "from_user_name": user.full_name,
                        "call_id": call_id,
                        "signal": signal_data
                    }
                }
                
                if target_id:
                    # تماس خصوصی
                    await manager.send_personal_message(signal_message, target_id)
                elif group_id:
                    # تماس گروهی
                    await manager.send_to_group(signal_message, group_id, exclude_user=user.id)
            
            elif message_type == "read_receipt":
                # تأیید خوانده شدن پیام
                message_id = data.get("message_id")
                receiver_id = data.get("receiver_id")
                group_id = data.get("group_id")
                
                receipt_data = {
                    "type": "read_receipt",
                    "data": {
                        "user_id": user.id,
                        "message_id": message_id
                    }
                }
                
                if receiver_id:
                    await manager.send_personal_message(receipt_data, receiver_id)
                elif group_id:
                    await manager.send_to_group(receipt_data, group_id, exclude_user=user.id)
    
    except WebSocketDisconnect:
        manager.disconnect(user.id, db)