from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_admin_user
from app.models import Movie, User
from app.schemas import MovieCreate, MovieOut, MovieUpdate

router = APIRouter(prefix="/movies", tags=["Movies"])


@router.get("", response_model=list[MovieOut])
def get_movies(
    city: str | None = Query(default=None),
    category: str | None = Query(default=None),
    language: str | None = Query(default=None),
    search: str | None = Query(default=None),
    sort: str | None = Query(default="latest"),
    db: Session = Depends(get_db),
):
    query = db.query(Movie)

    if city:
        query = query.filter(Movie.city == city)
    if category:
        query = query.filter(Movie.category == category)
    if language:
        query = query.filter(Movie.language == language)
    if search:
        query = query.filter(Movie.title.ilike(f"%{search}%"))

    if sort == "popularity":
        query = query.order_by(desc(Movie.popularity))
    else:
        query = query.order_by(desc(Movie.created_at))

    return query.all()


@router.get("/{movie_id}", response_model=MovieOut)
def get_movie(movie_id: int, db: Session = Depends(get_db)):
    movie = db.query(Movie).filter(Movie.id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    return movie


@router.post("", response_model=MovieOut)
def create_movie(
    payload: MovieCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    movie = Movie(**payload.model_dump())
    db.add(movie)
    db.commit()
    db.refresh(movie)
    return movie


@router.patch("/{movie_id}", response_model=MovieOut)
def update_movie(
    movie_id: int,
    payload: MovieUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    movie = db.query(Movie).filter(Movie.id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(movie, key, value)
    db.commit()
    db.refresh(movie)
    return movie


@router.delete("/{movie_id}")
def delete_movie(
    movie_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    movie = db.query(Movie).filter(Movie.id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    db.delete(movie)
    db.commit()
    return {"message": "Movie deleted"}
