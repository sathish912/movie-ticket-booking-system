from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import create_access_token, hash_password, verify_password
from app.database import get_db
from app.models import User
from app.schemas import TokenOut, UserLogin, UserRegister

router = APIRouter(tags=["Auth"])


@router.post("/register", response_model=TokenOut)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    role = "admin" if payload.email.endswith("@admin.com") else "user"
    try:
        hashed = hash_password(payload.password)
        user = User(
            name=payload.name,
            email=payload.email,
            password=hashed,
            role=role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail="Unable to create account")

    token = create_access_token({"sub": user.email, "role": user.role})
    return TokenOut(
        access_token=token,
        token_type="bearer",
        role=user.role,
        name=user.name,
    )


@router.post("/login", response_model=TokenOut)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({"sub": user.email, "role": user.role})
    return TokenOut(
        access_token=token,
        token_type="bearer",
        role=user.role,
        name=user.name,
    )
