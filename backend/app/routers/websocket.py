from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from typing import Dict, Set
from datetime import datetime
import json
from ..database import get_db
from ..auth import decode_token
from .. import models

router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int, db: Session):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            user.is_online = True
            user.last_seen = datetime.utcnow()
            db.commit()
        
        await self.broadcast_user_status(user_id, True, db)
    
    def disconnect(self, user_id: int, db: Session):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            user.is_online = False
            user.last_seen = datetime.utcnow()
            db.commit()
    
    async def send_personal_message(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            await self.active_connections[user_id].send_json(message)
    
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
                    "last_seen": user.last_seen.isoformat()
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
    payload = decode_token(token)
    if not payload:
        await websocket.close(code=1008)
        return
    
    email = payload.get("sub")
    user = db.query(models.User).filter(models.User.email == email).first()
    
    if not user or not user.is_active:
        await websocket.close(code=1008)
        return
    
    await manager.connect(websocket, user.id, db)
    
    try:
        while True:
            data = await websocket.receive_json()
            message_type = data.get("type")
            
            if message_type == "message":
                new_message = models.Message(
                    sender_id=user.id,
                    message_type=models.MessageType.TEXT,
                    content=data.get("content")
                )
                db.add(new_message)
                db.commit()
                db.refresh(new_message)
                
                broadcast_data = {
                    "type": "new_message",
                    "data": {
                        "id": new_message.id,
                        "sender_id": user.id,
                        "sender": {
                            "id": user.id,
                            "email": user.email,
                            "full_name": user.full_name,
                            "is_online": user.is_online
                        },
                        "message_type": "text",
                        "content": new_message.content,
                        "created_at": new_message.created_at.isoformat()
                    }
                }
                await manager.broadcast(broadcast_data)
            
            elif message_type == "typing":
                typing_data = {
                    "type": "typing",
                    "data": {
                        "user_id": user.id,
                        "full_name": user.full_name,
                        "is_typing": data.get("is_typing", False)
                    }
                }
                await manager.broadcast(typing_data, exclude_user=user.id)
    
    except WebSocketDisconnect:
        manager.disconnect(user.id, db)
        await manager.broadcast_user_status(user.id, False, db)