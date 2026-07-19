import email
from email import policy
from io import BytesIO

from fastapi import HTTPException, UploadFile

from app.core.config import get_settings


async def read_upload_as_text(file: UploadFile) -> str:
    settings = get_settings()
    filename = (file.filename or "").lower()
    ext = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""

    if ext not in settings.allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {settings.allowed_extensions}",
        )

    raw = await file.read()
    size_mb = len(raw) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_MB:
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({size_mb:.1f}MB). Max is {settings.MAX_UPLOAD_MB}MB.",
        )

    if ext == ".txt":
        return raw.decode("utf-8", errors="ignore")

    if ext == ".eml":
        msg = email.message_from_bytes(raw, policy=policy.default)
        parts = []
        if msg["subject"]:
            parts.append(f"Subject: {msg['subject']}")
        if msg["from"]:
            parts.append(f"From: {msg['from']}")
        body = msg.get_body(preferencelist=("plain", "html"))
        if body:
            parts.append(body.get_content())
        return "\n".join(parts)

    if ext == ".pdf":
        try:
            from pypdf import PdfReader
        except ImportError:
            raise HTTPException(
                status_code=500,
                detail="PDF support not installed on server (pypdf missing).",
            )
        reader = PdfReader(BytesIO(raw))
        return "\n".join(page.extract_text() or "" for page in reader.pages)

    raise HTTPException(status_code=400, detail="Unhandled file type")
