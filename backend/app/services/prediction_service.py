import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.models import Prediction, User
from app.ml.predictor import get_predictor
from app.services.breach_check_service import check_email_breaches
from app.services.url_reputation_service import check_url_reputation

logger = logging.getLogger(__name__)


class QuotaExceededError(Exception):
    pass


def get_scans_today(db: Session, user_id: str) -> int:
    day_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    return (
        db.query(func.count(Prediction.id))
        .filter(Prediction.user_id == user_id, Prediction.created_at >= day_start)
        .scalar()
        or 0
    )


def get_scans_remaining(db: Session, user_id: Optional[str]) -> Optional[int]:
    """None means unlimited (anonymous users, or quota disabled)."""
    settings = get_settings()
    if user_id is None:
        return None
    used = get_scans_today(db, user_id)
    return max(0, settings.DAILY_SCAN_QUOTA - used)


async def run_prediction(
    db: Session,
    email_text: str,
    user_id: Optional[str] = None,
    filename: Optional[str] = None,
    sender_email: Optional[str] = None,
    check_quota: bool = True,
) -> dict:
    settings = get_settings()
    predictor = get_predictor()

    if check_quota and user_id is not None:
        remaining = get_scans_remaining(db, user_id)
        if remaining is not None and remaining <= 0:
            raise QuotaExceededError(f"Daily scan limit of {settings.DAILY_SCAN_QUOTA} reached")

    result = predictor.predict(email_text, threshold=settings.SPAM_THRESHOLD)
    scanned_at = datetime.now(timezone.utc)

    url_reputation = None
    if result["suspicious_urls"]:
        url_reputation = await check_url_reputation(result["suspicious_urls"])

    breach_check = await check_email_breaches(sender_email) if sender_email else None

    record = Prediction(
        user_id=user_id,
        filename=filename,
        sender_email=sender_email,
        email_text=email_text if settings.STORE_RAW_EMAIL_TEXT else None,
        prediction=result["prediction"],
        confidence=result["confidence"],
        spam_probability=result["spam_probability"],
        category=result["category"],
        keywords=json.dumps(result["suspicious_keywords"]),
        suspicious_urls=json.dumps(result["suspicious_urls"]),
        url_reputation=json.dumps(url_reputation) if url_reputation else None,
        breach_check=json.dumps(breach_check) if breach_check else None,
        top_contributors=json.dumps(result.get("top_contributors", [])),
        model_version=result["model_version"],
        created_at=scanned_at,
    )
    db.add(record)

    if user_id is not None:
        user = db.query(User).filter(User.id == user_id).first()
        if user is not None:
            user.scan_count = (user.scan_count or 0) + 1

    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "filename": record.filename,
        "prediction": record.prediction,
        "confidence": record.confidence,
        "spam_probability": record.spam_probability,
        "category": record.category,
        "suspicious_keywords": result["suspicious_keywords"],
        "suspicious_urls": result["suspicious_urls"],
        "num_links": len(result["suspicious_urls"]),
        "model_version": record.model_version,
        "top_contributors": result.get("top_contributors", []),
        "url_reputation": url_reputation,
        "breach_check": breach_check,
        "scanned_at": scanned_at,
    }


def prediction_to_dict(record: Prediction) -> dict:
    return {
        "id": record.id,
        "filename": record.filename,
        "prediction": record.prediction,
        "confidence": record.confidence,
        "spam_probability": record.spam_probability,
        "category": record.category,
        "suspicious_keywords": json.loads(record.keywords or "[]"),
        "suspicious_urls": json.loads(record.suspicious_urls or "[]"),
        "num_links": len(json.loads(record.suspicious_urls or "[]")),
        "model_version": record.model_version,
        "top_contributors": json.loads(record.top_contributors or "[]"),
        "url_reputation": json.loads(record.url_reputation) if record.url_reputation else None,
        "breach_check": json.loads(record.breach_check) if record.breach_check else None,
        "scanned_at": record.created_at,
    }


def get_history(db: Session, user_id: str, page: int = 1, page_size: int = 20) -> dict:
    query = db.query(Prediction).filter(Prediction.user_id == user_id).order_by(Prediction.created_at.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [prediction_to_dict(p) for p in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_prediction_by_id(db: Session, prediction_id: str, user_id: str) -> Optional[dict]:
    record = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == user_id)
        .first()
    )
    return prediction_to_dict(record) if record else None


def get_prediction_raw(db: Session, prediction_id: str) -> Optional[Prediction]:
    return db.query(Prediction).filter(Prediction.id == prediction_id).first()


def delete_prediction(db: Session, prediction_id: str, user_id: str) -> bool:
    record = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == user_id)
        .first()
    )
    if record is None:
        return False
    db.delete(record)
    db.commit()
    return True


def export_history_csv(db: Session, user_id: str) -> str:
    import csv
    import io

    items = (
        db.query(Prediction)
        .filter(Prediction.user_id == user_id)
        .order_by(Prediction.created_at.desc())
        .all()
    )
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "filename", "prediction", "category", "confidence", "spam_probability", "created_at"])
    for p in items:
        writer.writerow([p.id, p.filename or "", p.prediction, p.category, p.confidence, p.spam_probability, p.created_at])
    return buf.getvalue()
