import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional
from fastapi import UploadFile, HTTPException
from PIL import Image
import aiofiles
from ..config import settings

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".mp4"}
ALLOWED_FILE_EXTENSIONS = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".txt", ".zip", ".rar"}


async def save_upload_file(file: UploadFile, file_type: str = "file") -> dict:
    file_size = 0
    content = await file.read()
    file_size = len(content)
    
    if file_size > 1000000000:
        raise HTTPException(
            status_code=413,
            detail=f"File size exceeds maximum allowed size"
        )
    

    file_ext = Path(file.filename).suffix.lower()
    
    if file_type == "image" and file_ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid image format. Allowed: {', '.join(ALLOWED_IMAGE_EXTENSIONS)}"
        )
    elif file_type == "file" and file_ext not in ALLOWED_FILE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file format. Allowed: {', '.join(ALLOWED_FILE_EXTENSIONS)}"
        )
    
    # ایجاد نام یونیک برای فایل
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    unique_id = str(uuid.uuid4())[:8]
    new_filename = f"{timestamp}_{unique_id}{file_ext}"
    
    # تعیین مسیر ذخیره
    upload_dir = Path("/app/uploads") / file_type
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = upload_dir / new_filename
    
    # ذخیره فایل
    async with aiofiles.open(file_path, 'wb') as f:
        await f.write(content)
    
    thumbnail_url = None
    if file_type == "image":
        try:
            thumbnail_url = await create_thumbnail(file_path)
        except Exception as e:
            print(f"Error creating thumbnail: {e}")
    
    return {
        "file_url": f"/{file_type}/{new_filename}",
        "file_name": file.filename,
        "file_size": file_size,
        "thumbnail_url": thumbnail_url
    }


async def create_thumbnail(image_path: Path, size: tuple = (200, 200)) -> Optional[str]:
    try:
        with Image.open(image_path) as img:
            img.thumbnail(size)
            
            thumbnail_dir = Path("/app/uploads") / "thumbnails"
            thumbnail_dir.mkdir(parents=True, exist_ok=True)
            
            thumbnail_filename = f"thumb_{image_path.name}"
            thumbnail_path = thumbnail_dir / thumbnail_filename
            
            img.save(thumbnail_path)
            
            return f"/thumbnails/{thumbnail_filename}"
    except Exception as e:
        print(f"Thumbnail creation error: {e}")
        return None