from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Booking, BookingSeat, Show, User
from app.schemas import BookingCreate, BookingOut

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.post("", response_model=BookingOut)
def create_booking(
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not payload.seats:
        raise HTTPException(status_code=400, detail="Please select at least one seat")

    show = db.query(Show).filter(Show.id == payload.show_id).first()
    if not show:
        raise HTTPException(status_code=404, detail="Show not found")

    seats = sorted(set([seat.strip().upper() for seat in payload.seats if seat.strip()]))
    if not seats:
        raise HTTPException(status_code=400, detail="Invalid seats")

    total_price = show.price_per_seat * len(seats)
    booking = Booking(
        user_id=current_user.id,
        show_id=payload.show_id,
        selected_seats=seats,
        total_price=total_price,
        status="confirmed",
        qr_code_data=f"TICKET-{uuid4()}",
    )
    db.add(booking)
    db.flush()

    try:
        for seat in seats:
            db.add(BookingSeat(booking_id=booking.id, show_id=show.id, seat_label=seat))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="One or more seats are already booked. Please choose different seats.",
        )

    db.refresh(booking)
    return booking


@router.get("", response_model=list[BookingOut])
def get_user_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.created_at.desc())
        .all()
    )
