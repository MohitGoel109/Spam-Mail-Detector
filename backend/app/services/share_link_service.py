from typing import Optional

from sqlalchemy.orm import Session

from app.database.models import Prediction, ShareLink


def create_share_link(db: Session, prediction_id: str, user_id: str) -> Optional[str]:
    prediction = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == user_id)
        .first()
    )
    if prediction is None:
        return None

    existing = db.query(ShareLink).filter(ShareLink.prediction_id == prediction_id).first()
    if existing:
        return existing.token

    link = ShareLink(prediction_id=prediction_id)
    db.add(link)
    db.commit()
    db.refresh(link)
    return link.token


def get_prediction_by_share_token(db: Session, token: str) -> Optional[Prediction]:
    link = db.query(ShareLink).filter(ShareLink.token == token).first()
    if link is None:
        return None
    return db.query(Prediction).filter(Prediction.id == link.prediction_id).first()


def revoke_share_link(db: Session, prediction_id: str, user_id: str) -> bool:
    prediction = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == user_id)
        .first()
    )
    if prediction is None:
        return False
    db.query(ShareLink).filter(ShareLink.prediction_id == prediction_id).delete()
    db.commit()
    return True
