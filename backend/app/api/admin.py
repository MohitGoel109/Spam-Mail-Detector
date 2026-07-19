from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_admin
from app.database.models import Prediction, User
from app.database.session import get_db

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.get("/stats")
async def admin_stats(_: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    total_users = db.query(User).count()
    predictions = db.query(Prediction).all()
    total_predictions = len(predictions)
    spam_count = sum(1 for p in predictions if p.prediction == "spam")
    active_user_ids = {p.user_id for p in predictions if p.user_id}

    return {
        "total_users": total_users,
        "active_users": len(active_user_ids),
        "total_predictions": total_predictions,
        "spam_predictions": spam_count,
        "safe_predictions": total_predictions - spam_count,
    }


@router.get("/users")
async def admin_list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(User).order_by(User.created_at.desc())
    total = query.count()
    users = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "id": u.id, "email": u.email, "full_name": u.full_name,
                "is_admin": u.is_admin, "scan_count": u.scan_count,
                "created_at": u.created_at,
            }
            for u in users
        ],
        "total": total, "page": page, "page_size": page_size,
    }


@router.get("/predictions")
async def admin_list_predictions(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(Prediction).order_by(Prediction.created_at.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "id": p.id, "user_id": p.user_id, "prediction": p.prediction,
                "category": p.category, "confidence": p.confidence,
                "created_at": p.created_at,
            }
            for p in items
        ],
        "total": total, "page": page, "page_size": page_size,
    }
