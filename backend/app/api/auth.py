from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.database.models import User
from app.database.session import get_db
from app.schemas.auth import LoginRequest, MeResponse, SignupRequest, TokenResponse
from app.services.login_attempt_service import is_locked_out, record_login_attempt
from app.services.rank_service import get_rank_title

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/signup", response_model=TokenResponse)
async def signup(body: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == body.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user = User(
        email=body.email.lower(),
        full_name=body.full_name,
        password_hash=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return TokenResponse(
        access_token=token, user_id=user.id, email=user.email,
        full_name=user.full_name, is_admin=user.is_admin,
    )


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: Session = Depends(get_db)):
    email = body.email.lower()

    locked, minutes_remaining = is_locked_out(db, email)
    if locked:
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed login attempts. Try again in {minutes_remaining} minute(s).",
        )

    user = db.query(User).filter(User.email == email).first()
    if user is None or not verify_password(body.password, user.password_hash):
        record_login_attempt(db, email, success=False)
        raise HTTPException(status_code=401, detail="Invalid email or password")

    record_login_attempt(db, email, success=True)
    token = create_access_token(user.id, user.email)
    return TokenResponse(
        access_token=token, user_id=user.id, email=user.email,
        full_name=user.full_name, is_admin=user.is_admin,
    )


@router.get("/me", response_model=MeResponse)
async def get_me(user: User = Depends(get_current_user)):
    return MeResponse(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_admin=user.is_admin,
        scan_count=user.scan_count,
        rank_title=get_rank_title(user.scan_count),
    )
