from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.models import Prediction, User
from app.database.session import get_db
from app.services.prediction_service import get_scans_remaining
from app.services.rank_service import get_rank_title

router = APIRouter(prefix="/api/v1", tags=["dashboard"])


@router.get("/dashboard")
async def dashboard_stats(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    predictions = db.query(Prediction).filter(Prediction.user_id == user.id).all()
    total = len(predictions)
    spam = sum(1 for p in predictions if p.prediction == "spam")

    return {
        "total_emails": total,
        "spam_emails": spam,
        "safe_emails": total - spam,
        "total_reports": total,
        "rank_title": get_rank_title(user.scan_count),
        "scan_count": user.scan_count,
        "scans_remaining_today": get_scans_remaining(db, user.id),
    }
