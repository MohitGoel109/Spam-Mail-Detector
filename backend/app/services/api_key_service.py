import hashlib
import secrets
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from app.database.models import ApiKey, User

KEY_PREFIX = "sk_live_"


def _hash_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode()).hexdigest()


def generate_api_key(db: Session, user_id: str, label: Optional[str] = None) -> str:
    """Returns the raw key ONCE — only the hash is stored, so this is the
    only time the caller will ever see the full key."""
    raw_key = KEY_PREFIX + secrets.token_urlsafe(32)
    key_row = ApiKey(
        user_id=user_id,
        key_hash=_hash_key(raw_key),
        key_prefix=raw_key[:16],
        label=label,
    )
    db.add(key_row)
    db.commit()
    return raw_key


def verify_api_key(db: Session, raw_key: str) -> Optional[User]:
    if not raw_key.startswith(KEY_PREFIX):
        return None
    key_hash = _hash_key(raw_key)
    key_row = db.query(ApiKey).filter(ApiKey.key_hash == key_hash, ApiKey.revoked.is_(False)).first()
    if key_row is None:
        return None

    key_row.usage_count = (key_row.usage_count or 0) + 1
    key_row.last_used_at = datetime.now(timezone.utc)
    db.commit()

    return db.query(User).filter(User.id == key_row.user_id).first()


def list_api_keys(db: Session, user_id: str) -> list[ApiKey]:
    return (
        db.query(ApiKey)
        .filter(ApiKey.user_id == user_id, ApiKey.revoked.is_(False))
        .order_by(ApiKey.created_at.desc())
        .all()
    )


def revoke_api_key(db: Session, user_id: str, key_id: str) -> bool:
    key_row = db.query(ApiKey).filter(ApiKey.id == key_id, ApiKey.user_id == user_id).first()
    if key_row is None:
        return False
    key_row.revoked = True
    db.commit()
    return True
