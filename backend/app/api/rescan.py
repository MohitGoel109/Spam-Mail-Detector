from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.models import User
from app.database.session import get_db
from app.services.achievements_service import get_earned_badges
from app.services.rescan_service import cancel_rescan, list_rescans, schedule_rescan

router = APIRouter(prefix="/api/v1", tags=["rescan"])


class ScheduleRescanRequest(BaseModel):
    prediction_id: str
    run_in_hours: float = 24.0


@router.post("/rescan")
async def create_rescan(
    body: ScheduleRescanRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.run_in_hours <= 0 or body.run_in_hours > 24 * 30:
        raise HTTPException(status_code=400, detail="run_in_hours must be between 0 and 720 (30 days)")

    run_at_dt = datetime.now(timezone.utc) + timedelta(hours=body.run_in_hours)

    rescan = schedule_rescan(db, body.prediction_id, user.id, run_at_dt)
    if rescan is None:
        raise HTTPException(status_code=404, detail="Prediction not found")
    return {"id": rescan.id, "run_at": rescan.run_at, "completed": rescan.completed}


@router.get("/rescan")
async def get_rescans(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rescans = list_rescans(db, user.id)
    return [
        {
            "id": r.id, "prediction_id": r.prediction_id, "run_at": r.run_at,
            "completed": r.completed, "result_summary": r.result_summary,
        }
        for r in rescans
    ]


@router.delete("/rescan/{rescan_id}")
async def delete_rescan(
    rescan_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ok = cancel_rescan(db, user.id, rescan_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Scheduled rescan not found or already completed")
    return {"status": "cancelled"}


@router.get("/achievements")
async def get_achievements(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {"badges": get_earned_badges(db, user)}
