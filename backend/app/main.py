from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import Base, engine
from app.routers import admin, auth, bookings, movies, shows

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Movie Ticket Booking API")
media_dir = Path(__file__).resolve().parent.parent / "media"
media_dir.mkdir(parents=True, exist_ok=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/media", StaticFiles(directory=media_dir), name="media")

app.include_router(auth.router)
app.include_router(movies.router)
app.include_router(shows.router)
app.include_router(shows.admin_router)
app.include_router(bookings.router)
app.include_router(admin.router)


@app.get("/")
def root():
    return {"message": "Movie Ticket Booking API is running"}
