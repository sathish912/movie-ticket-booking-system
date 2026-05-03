from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_admin_user
from app.models import Booking, Movie, Show, User
from app.schemas import BookingOut, UserOut

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/bookings", response_model=list[BookingOut])
def get_all_bookings(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    rows = db.query(Booking).order_by(Booking.created_at.desc()).all()
    return rows


@router.get("/users", response_model=list[UserOut])
def get_all_users(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    total_movies = db.query(func.count(Movie.id)).scalar() or 0
    total_shows = db.query(func.count(Show.id)).scalar() or 0
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_bookings = db.query(func.count(Booking.id)).scalar() or 0
    revenue = db.query(func.coalesce(func.sum(Booking.total_price), 0)).scalar() or 0

    return {
        "total_movies": total_movies,
        "total_shows": total_shows,
        "total_users": total_users,
        "total_bookings": total_bookings,
        "total_revenue": revenue,
    }
