from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    class Config:
        from_attributes = True


class MovieCreate(BaseModel):
    title: str
    description: str
    language: str
    duration: str = Field(pattern=r"^\d{2}:\d{2}:\d{2}$")
    category: str
    city: str
    popularity: int = 0
    poster_url: Optional[str] = None
    trailer_url: Optional[str] = None
    images: Optional[list[str]] = Field(default_factory=list)


class MovieUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    language: Optional[str] = None
    duration: Optional[str] = Field(default=None, pattern=r"^\d{2}:\d{2}:\d{2}$")
    category: Optional[str] = None
    city: Optional[str] = None
    popularity: Optional[int] = None
    poster_url: Optional[str] = None
    trailer_url: Optional[str] = None
    images: Optional[list[str]] = None


class MovieOut(MovieCreate):

    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class TheaterCreate(BaseModel):
    name: str
    city: str
    address: str


class ScreenCreate(BaseModel):
    theater_id: int
    name: str
    total_seats: int
    layout: Optional[list[list[str]]] = None


class TheaterOut(TheaterCreate):
    id: int

    class Config:
        from_attributes = True


class ScreenOut(ScreenCreate):
    id: int

    class Config:
        from_attributes = True


class ShowCreate(BaseModel):
    movie_id: int
    screen_id: int
    start_time: datetime
    price_per_seat: float = 200.0


class ShowOut(BaseModel):
    id: int
    movie_id: int
    screen_id: int
    start_time: datetime
    price_per_seat: float

    class Config:
        from_attributes = True


class BookingCreate(BaseModel):
    show_id: int
    seats: list[str]


class BookingOut(BaseModel):
    id: int
    user_id: int
    show_id: int
    selected_seats: list[str]
    total_price: float
    status: str
    qr_code_data: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
