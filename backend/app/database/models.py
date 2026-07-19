import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.session import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String, nullable=True)
    password_hash = Column(String, nullable=False)
    is_admin = Column(Boolean, nullable=False, default=False)
    scan_count = Column(Integer, nullable=False, default=0)  # for rank/title system
    created_at = Column(DateTime, default=utcnow)

    predictions = relationship("Prediction", back_populates="user", cascade="all, delete-orphan")


class LoginAttempt(Base):
    """Tracks failed login attempts per email, for brute-force lockout."""
    __tablename__ = "login_attempts"

    id = Column(String, primary_key=True, default=gen_uuid)
    email = Column(String, nullable=False, index=True)
    attempted_at = Column(DateTime, default=utcnow)
    success = Column(Boolean, nullable=False, default=False)


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    email_text = Column(Text, nullable=True)  # NULL when STORE_RAW_EMAIL_TEXT=False
    filename = Column(String, nullable=True)  # for batch scans, original filename
    sender_email = Column(String, nullable=True)  # optional, for breach checking
    prediction = Column(String, nullable=False)  # "spam" | "not_spam"
    confidence = Column(Float, nullable=False)
    spam_probability = Column(Float, nullable=False)
    category = Column(String, nullable=False)
    keywords = Column(Text, nullable=False, default="[]")  # JSON-encoded list
    suspicious_urls = Column(Text, nullable=False, default="[]")  # JSON-encoded list
    url_reputation = Column(Text, nullable=True)  # JSON-encoded dict, safe browsing results
    breach_check = Column(Text, nullable=True)  # JSON-encoded dict, HIBP results
    top_contributors = Column(Text, nullable=True)  # JSON-encoded list, explainability
    model_version = Column(String, nullable=False, default="v1.0.0")
    created_at = Column(DateTime, default=utcnow, index=True)

    user = relationship("User", back_populates="predictions")


class ApiKey(Base):
    """Developer API keys for calling /predict programmatically."""
    __tablename__ = "api_keys"

    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    key_hash = Column(String, nullable=False, unique=True, index=True)
    key_prefix = Column(String, nullable=False)  # first 8 chars shown to user for identification
    label = Column(String, nullable=True)
    usage_count = Column(Integer, nullable=False, default=0)
    last_used_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    revoked = Column(Boolean, nullable=False, default=False)


class ScheduledRescan(Base):
    """A prediction marked for automatic re-checking at a future time."""
    __tablename__ = "scheduled_rescans"

    id = Column(String, primary_key=True, default=gen_uuid)
    prediction_id = Column(String, ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    run_at = Column(DateTime, nullable=False, index=True)
    completed = Column(Boolean, nullable=False, default=False)
    result_summary = Column(Text, nullable=True)  # JSON-encoded dict once completed
    created_at = Column(DateTime, default=utcnow)


class ShareLink(Base):
    """Public, read-only share tokens for a prediction report."""
    __tablename__ = "share_links"

    id = Column(String, primary_key=True, default=gen_uuid)
    prediction_id = Column(String, ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False)
    token = Column(String, unique=True, nullable=False, index=True, default=gen_uuid)
    created_at = Column(DateTime, default=utcnow)
