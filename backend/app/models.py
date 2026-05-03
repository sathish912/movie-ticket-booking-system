from datetime import datetime

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    bookings = relationship("Booking", back_populates="user")


class Movie(Base):
    __tablename__ = "movies"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, index=True)
    description = Column(Text, nullable=False)
    language = Column(String(60), nullable=False)
    duration = Column(String(8), nullable=False)  # HH:MM:SS
    category = Column(String(80), nullable=False, index=True)
    city = Column(String(80), nullable=False, index=True)
    popularity = Column(Integer, default=0)
    poster_url = Column(String(400), nullable=True)
    trailer_url = Column(String(400), nullable=True)
    images = Column(JSON, nullable=True, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)

    shows = relationship("Show", back_populates="movie", cascade="all, delete-orphan")


class Theater(Base):
    __tablename__ = "theaters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    city = Column(String(80), nullable=False, index=True)
    address = Column(String(255), nullable=False)

    screens = relationship("Screen", back_populates="theater", cascade="all, delete-orphan")


class Screen(Base):
    __tablename__ = "screens"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    total_seats = Column(Integer, nullable=False, default=60)
    layout = Column(JSON, nullable=True)
    theater_id = Column(Integer, ForeignKey("theaters.id"), nullable=False)

    theater = relationship("Theater", back_populates="screens")
    shows = relationship("Show", back_populates="screen", cascade="all, delete-orphan")


class Show(Base):
    __tablename__ = "shows"

    id = Column(Integer, primary_key=True, index=True)
    movie_id = Column(Integer, ForeignKey("movies.id"), nullable=False)
    screen_id = Column(Integer, ForeignKey("screens.id"), nullable=False)
    start_time = Column(DateTime, nullable=False, index=True)
    price_per_seat = Column(Float, nullable=False, default=200.0)

    movie = relationship("Movie", back_populates="shows")
    screen = relationship("Screen", back_populates="shows")
    bookings = relationship("Booking", back_populates="show", cascade="all, delete-orphan")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    show_id = Column(Integer, ForeignKey("shows.id"), nullable=False)
    selected_seats = Column(JSON, nullable=False)
    total_price = Column(Float, nullable=False)
    status = Column(String(30), nullable=False, default="confirmed")
    qr_code_data = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="bookings")
    show = relationship("Show", back_populates="bookings")
    seats = relationship("BookingSeat", back_populates="booking", cascade="all, delete-orphan")


class BookingSeat(Base):
    __tablename__ = "booking_seats"
    __table_args__ = (UniqueConstraint("show_id", "seat_label", name="uq_show_seat"),)

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    show_id = Column(Integer, ForeignKey("shows.id"), nullable=False, index=True)
    seat_label = Column(String(10), nullable=False)

    booking = relationship("Booking", back_populates="seats")
