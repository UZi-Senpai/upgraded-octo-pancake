from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .database import Base, engine
from .routers import admin, auth, developers, jobs, users

WEB_DIR = Path(__file__).resolve().parents[2] / "web"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="DevHive API", version="1.0.0", lifespan=lifespan)

# API routes (registered first, so they win over static files)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(developers.router)
app.include_router(jobs.router)
app.include_router(admin.router)

# The website: plain HTML/CSS/JS pages in /web, e.g. http://localhost:8000/login.html
app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")
