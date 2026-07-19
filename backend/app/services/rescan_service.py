import json
import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from app.database.models import Prediction, ScheduledRescan
from app.services.url_reputation_service import check_url_reputation

logger = logging.getLogger(__name__)


def schedule_rescan(db: Session, prediction_id: str, user_id: str, run_at: datetime) -> Optional[ScheduledRescan]:
    prediction = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == user_id)
        .first()
    )
    if prediction is None:
        return None

    rescan = ScheduledRescan(prediction_id=prediction_id, user_id=user_id, run_at=run_at)
    db.add(rescan)
    db.commit()
    db.refresh(rescan)
    return rescan


def list_rescans(db: Session, user_id: str) -> list[ScheduledRescan]:
    return (
        db.query(ScheduledRescan)
        .filter(ScheduledRescan.user_id == user_id)
        .order_by(ScheduledRescan.run_at.desc())
        .all()
    )


def cancel_rescan(db: Session, user_id: str, rescan_id: str) -> bool:
    rescan = (
        db.query(ScheduledRescan)
        .filter(ScheduledRescan.id == rescan_id, ScheduledRescan.user_id == user_id, ScheduledRescan.completed.is_(False))
        .first()
    )
    if rescan is None:
        return False
    db.delete(rescan)
    db.commit()
    return True


async def process_due_rescans(db: Session) -> int:
    """Runs any rescans whose scheduled time has passed. Re-checks URL
    reputation for the original prediction's URLs (the model prediction
    itself doesn't change, but a URL's reputation can, which is the whole
    point of a rescan). Returns the number processed."""
    now = datetime.now(timezone.utc)
    due = (
        db.query(ScheduledRescan)
        .filter(ScheduledRescan.completed.is_(False), ScheduledRescan.run_at <= now)
        .all()
    )

    processed = 0
    for rescan in due:
        prediction = db.query(Prediction).filter(Prediction.id == rescan.prediction_id).first()
        if prediction is None:
            rescan.completed = True
            continue

        urls = json.loads(prediction.suspicious_urls or "[]")
        new_reputation = await check_url_reputation(urls) if urls else None

        rescan.completed = True
        rescan.result_summary = json.dumps({
            "checked_at": now.isoformat(),
            "url_reputation": new_reputation,
            "changed": (new_reputation or {}).get("flagged_count", 0) > 0,
        })
        if new_reputation:
            prediction.url_reputation = json.dumps(new_reputation)
        processed += 1

    if processed:
        db.commit()
    return processed
