from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.models import Prediction, User

BADGE_DEFINITIONS = [
    {"id": "first_catch", "label": "First Catch", "description": "Flagged your first spam email"},
    {"id": "ten_scans", "label": "Getting Started", "description": "Completed 10 scans"},
    {"id": "hundred_scans", "label": "Centurion", "description": "Completed 100 scans"},
    {"id": "batch_master", "label": "Batch Master", "description": "Ran a batch scan of 5+ files at once"},
    {"id": "phishing_hunter", "label": "Phishing Hunter", "description": "Caught 10 phishing attempts"},
    {"id": "sharer", "label": "Sharer", "description": "Created a shareable report link"},
]


def get_earned_badges(db: Session, user: User) -> list[dict]:
    predictions = db.query(Prediction).filter(Prediction.user_id == user.id).all()
    spam_count = sum(1 for p in predictions if p.prediction == "spam")
    phishing_count = sum(1 for p in predictions if p.category == "phishing")

    # A "batch" is inferred from multiple predictions created within the
    # same second for this user (our batch endpoint writes them in one pass).
    from collections import Counter
    timestamps = Counter(p.created_at.replace(microsecond=0) for p in predictions)
    has_batch = any(count >= 5 for count in timestamps.values())

    has_share = db.execute(
        text(
            "select 1 from share_links sl join predictions p on p.id = sl.prediction_id "
            "where p.user_id = :uid limit 1"
        ),
        {"uid": user.id},
    ).first() is not None

    earned_ids = set()
    if spam_count >= 1:
        earned_ids.add("first_catch")
    if len(predictions) >= 10:
        earned_ids.add("ten_scans")
    if len(predictions) >= 100:
        earned_ids.add("hundred_scans")
    if has_batch:
        earned_ids.add("batch_master")
    if phishing_count >= 10:
        earned_ids.add("phishing_hunter")
    if has_share:
        earned_ids.add("sharer")

    return [
        {**b, "earned": b["id"] in earned_ids}
        for b in BADGE_DEFINITIONS
    ]
