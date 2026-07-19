import logging
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_optional_user
from app.database.models import User
from app.database.session import get_db
from app.ml.predictor import SpamPredictorNotLoadedError
from app.schemas.prediction import BatchPredictResponse, PredictRequest, PredictResponse
from app.services.prediction_service import (
    QuotaExceededError,
    get_scans_remaining,
    run_prediction,
)
from app.utils.file_parser import read_upload_as_text

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1", tags=["prediction"])


@router.post("/predict", response_model=PredictResponse)
async def predict_email(
    body: PredictRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    try:
        result = await run_prediction(
            db, body.email_text, user_id=user.id if user else None, sender_email=body.sender_email,
        )
    except SpamPredictorNotLoadedError:
        raise HTTPException(status_code=503, detail="Model not ready. Try again shortly.")
    except QuotaExceededError as e:
        raise HTTPException(status_code=429, detail=str(e))
    return result


@router.post("/predict/file", response_model=PredictResponse)
async def predict_email_file(
    file: UploadFile = File(...),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    text = await read_upload_as_text(file)
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from file")
    try:
        result = await run_prediction(
            db, text, user_id=user.id if user else None, filename=file.filename,
        )
    except SpamPredictorNotLoadedError:
        raise HTTPException(status_code=503, detail="Model not ready. Try again shortly.")
    except QuotaExceededError as e:
        raise HTTPException(status_code=429, detail=str(e))
    return result


@router.post("/predict/batch", response_model=BatchPredictResponse)
async def predict_batch(
    files: list[UploadFile] = File(...),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if len(files) > settings.MAX_BATCH_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Too many files. Max {settings.MAX_BATCH_FILES} per batch.",
        )

    results = []
    failed = []

    for f in files:
        try:
            text = await read_upload_as_text(f)
            if not text.strip():
                failed.append({"filename": f.filename, "error": "No extractable text"})
                continue
            result = await run_prediction(
                db, text, user_id=user.id if user else None, filename=f.filename,
            )
            results.append(result)
        except QuotaExceededError as e:
            failed.append({"filename": f.filename, "error": str(e)})
            break  # stop processing further files once quota is hit
        except SpamPredictorNotLoadedError:
            raise HTTPException(status_code=503, detail="Model not ready. Try again shortly.")
        except HTTPException as e:
            failed.append({"filename": f.filename, "error": e.detail})
        except Exception as e:
            logger.exception("Batch scan failed for %s", f.filename)
            failed.append({"filename": f.filename, "error": "Failed to process file"})

    remaining = get_scans_remaining(db, user.id) if user else None
    return BatchPredictResponse(results=results, failed=failed, scans_remaining_today=remaining)


@router.get("/predict/quota")
async def get_quota(
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    remaining = get_scans_remaining(db, user.id) if user else None
    return {
        "scans_remaining_today": remaining,
        "daily_quota": settings.DAILY_SCAN_QUOTA if user else None,
    }
