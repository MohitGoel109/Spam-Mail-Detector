from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.models import LoginAttempt


def record_login_attempt(db: Session, email: str, success: bool) -> None:
    db.add(LoginAttempt(email=email.lower(), success=success))
    db.commit()


def is_locked_out(db: Session, email: str) -> tuple[bool, int]:
    """Returns (is_locked, minutes_remaining)."""
    settings = get_settings()
    window_start = datetime.now(timezone.utc) - timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)

    recent_attempts = (
        db.query(LoginAttempt)
        .filter(LoginAttempt.email == email.lower())
        .filter(LoginAttempt.attempted_at >= window_start)
        .order_by(LoginAttempt.attempted_at.desc())
        .all()
    )

    # If there's been a successful login more recently than the failures, not locked out
    failed_streak = []
    for attempt in recent_attempts:
        if attempt.success:
            break
        failed_streak.append(attempt)

    if len(failed_streak) < settings.MAX_LOGIN_ATTEMPTS:
        return False, 0

    oldest_relevant = failed_streak[settings.MAX_LOGIN_ATTEMPTS - 1]
    unlock_at = oldest_relevant.attempted_at.replace(tzinfo=timezone.utc) + timedelta(
        minutes=settings.LOGIN_LOCKOUT_MINUTES
    )
    remaining = unlock_at - datetime.now(timezone.utc)
    if remaining.total_seconds() <= 0:
        return False, 0
    return True, max(1, int(remaining.total_seconds() // 60) + 1)
