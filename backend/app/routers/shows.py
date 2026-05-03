from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_admin_user
from app.models import BookingSeat, Movie, Screen, Show, Theater, User
from app.schemas import ScreenCreate, ScreenOut, ShowCreate, ShowOut, TheaterCreate, TheaterOut

router = APIRouter(prefix="/shows", tags=["Shows"])
admin_router = APIRouter(prefix="/admin", tags=["Admin - Theaters/Screens"])


@admin_router.post("/theaters")
def create_theater(
    payload: TheaterCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    theater = Theater(**payload.model_dump())
    db.add(theater)
    db.commit()
    db.refresh(theater)
    return theater


@admin_router.post("/screens", response_model=ScreenOut)
def create_screen(
    payload: ScreenCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    theater = db.query(Theater).filter(Theater.id == payload.theater_id).first()
    if not theater:
        raise HTTPException(status_code=404, detail="Theater not found")

    screen_data = payload.model_dump()
    if payload.layout:
        screen_data["total_seats"] = sum(
            1 for row in payload.layout for label in row if label and label.strip()
        )

    screen = Screen(**screen_data)
    db.add(screen)
    db.commit()
    db.refresh(screen)
    return screen


@admin_router.get("/theaters", response_model=list[TheaterOut])
def list_theaters(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    theaters = db.query(Theater).order_by(Theater.name).all()
    return theaters


@admin_router.get("/screens", response_model=list[ScreenOut])
def list_screens(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    screens = db.query(Screen).order_by(Screen.name).all()
    return screens


@router.post("", response_model=ShowOut)
def create_show(
    payload: ShowCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    movie = db.query(Movie).filter(Movie.id == payload.movie_id).first()
    screen = db.query(Screen).filter(Screen.id == payload.screen_id).first()
    if not movie or not screen:
        raise HTTPException(status_code=404, detail="Movie or Screen not found")

    show = Show(**payload.model_dump())
    db.add(show)
    db.commit()
    db.refresh(show)
    return show


@router.get("", response_model=list[ShowOut])
def get_shows(
    movie_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Show)
    if movie_id:
        query = query.filter(Show.movie_id == movie_id)
    return query.order_by(Show.start_time).all()


@router.get("/{show_id}/seats")
def get_booked_seats(show_id: int, db: Session = Depends(get_db)):
    show = db.query(Show).filter(Show.id == show_id).first()
    if not show:
        raise HTTPException(status_code=404, detail="Show not found")

    booked = (
        db.query(BookingSeat.seat_label).filter(BookingSeat.show_id == show_id).all()
    )

    total_seats = show.screen.total_seats
    return {
        "booked_seats": [seat[0] for seat in booked],
        "total_seats": total_seats,
        "columns": 10,
        "layout": show.screen.layout,
    }
