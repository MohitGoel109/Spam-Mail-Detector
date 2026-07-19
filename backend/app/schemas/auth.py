from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    full_name: Optional[str] = None
    is_admin: bool = False


class MeResponse(BaseModel):
    user_id: str
    email: str
    full_name: Optional[str] = None
    is_admin: bool = False
    scan_count: int = 0
    rank_title: str = "Novice Hunter"
