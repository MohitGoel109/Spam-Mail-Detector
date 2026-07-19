from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse, PlainTextResponse, Response
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.models import User
from app.database.session import get_db
from app.services.prediction_service import (
    delete_prediction,
    export_history_csv,
    get_history,
    get_prediction_by_id,
    prediction_to_dict,
)
from app.services.report_service import render_html_report, render_pdf_report
from app.services.share_link_service import (
    create_share_link,
    get_prediction_by_share_token,
    revoke_share_link,
)

router = APIRouter(prefix="/api/v1", tags=["history"])


@router.get("/history")
async def history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_history(db, user.id, page=page, page_size=page_size)


@router.get("/history/export")
async def export_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    csv_text = export_history_csv(db, user.id)
    return PlainTextResponse(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="scan-history.csv"'},
    )


@router.get("/report/{prediction_id}")
async def get_report(
    prediction_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = get_prediction_by_id(db, prediction_id, user.id)
    if record is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return record


@router.get("/report/{prediction_id}/download")
async def download_report(
    prediction_id: str,
    format: str = Query("pdf", pattern="^(pdf|html)$"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = get_prediction_by_id(db, prediction_id, user.id)
    if record is None:
        raise HTTPException(status_code=404, detail="Report not found")

    if format == "html":
        html = render_html_report(record)
        return HTMLResponse(
            content=html,
            headers={"Content-Disposition": f'attachment; filename="report-{prediction_id}.html"'},
        )

    pdf_bytes = render_pdf_report(record)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="report-{prediction_id}.pdf"'},
    )


@router.delete("/report/{prediction_id}")
async def remove_report(
    prediction_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ok = delete_prediction(db, prediction_id, user.id)
    if not ok:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"status": "deleted", "id": prediction_id}


@router.post("/report/{prediction_id}/share")
async def share_report(
    prediction_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    token = create_share_link(db, prediction_id, user.id)
    if token is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"share_token": token}


@router.delete("/report/{prediction_id}/share")
async def unshare_report(
    prediction_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ok = revoke_share_link(db, prediction_id, user.id)
    if not ok:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"status": "revoked"}


@router.get("/share/{token}")
async def view_shared_report(token: str, db: Session = Depends(get_db)):
    """Public endpoint — no auth required. Read-only view of a shared scan result."""
    record = get_prediction_by_share_token(db, token)
    if record is None:
        raise HTTPException(status_code=404, detail="This share link is invalid or has been revoked")
    return prediction_to_dict(record)
