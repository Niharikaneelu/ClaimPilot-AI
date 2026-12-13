from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from email_validator import validate_email, EmailNotValidError

from backend.app.core.database import get_db
from backend.app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)
from backend.app.core.auth import get_current_user
from backend.app.models.user import User
from backend.app.schemas.auth import (
    UserRegister,
    UserLogin,
    TokenResponse
)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


def normalize_email(email):

    try:
        return validate_email(
            email.strip(),
            check_deliverability=False
        ).normalized.casefold()

    except EmailNotValidError:
        raise HTTPException(422, "Invalid email address")


@router.post("/register", status_code=201)
def register(
    payload: UserRegister,
    db: Session = Depends(get_db)
):

    email = normalize_email(payload.email)

    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role="POLICYHOLDER"
    )

    db.add(user)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "Email already registered"
        )

    db.refresh(user)

    return {
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role
    }


@router.post("/login", response_model=TokenResponse)
def login(
    payload: UserLogin,
    db: Session = Depends(get_db)
):

    email = normalize_email(payload.email)

    user = db.query(User).filter(
        User.email == email
    ).first()

    if (
        not user
        or not user.is_active
        or not verify_password(
            payload.password,
            user.password_hash
        )
    ):
        raise HTTPException(
            401,
            "Invalid email or password"
        )

    return {
        "access_token": create_access_token(
            user.id,
            user.role
        ),
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id
    }


@router.get("/me")
def get_profile(
    user: User = Depends(get_current_user)
):

    return {
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role
    }
