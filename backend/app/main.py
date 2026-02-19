from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from .database import engine, Base
from .routers import auth, users, messages, websocket, groups, calls


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Team Chat API",
    description="Real-time team chat application with file sharing and voice/video calls",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Upload directory
UPLOAD_DIR = "/app/uploads"
upload_dir = Path(UPLOAD_DIR)
upload_dir.mkdir(parents=True, exist_ok=True)
for subdir in ["image", "file", "thumbnails"]:
    (upload_dir / subdir).mkdir(parents=True, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(messages.router)
app.include_router(groups.router)
app.include_router(calls.router)
app.include_router(websocket.router)


@app.get("/")
async def root():
    return {
        "message": "Team Chat API",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "auth": "/auth",
            "users": "/users",
            "messages": "/messages",
            "groups": "/groups",
            "calls": "/calls",
            "websocket": "/ws"
        }
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}