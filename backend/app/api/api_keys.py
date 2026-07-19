from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.models import User
from app.database.session import get_db
from app.services.api_key_service import generate_api_key, list_api_keys, revoke_api_key

router = APIRouter(prefix="/api/v1/api-keys", tags=["api-keys"])


class CreateApiKeyRequest(BaseModel):
    label: Optional[str] = None


@router.post("")
async def create_api_key(
    body: CreateApiKeyRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_key = generate_api_key(db, user.id, label=body.label)
    return {
        "api_key": raw_key,
        "warning": "This key is shown only once. Store it securely — it cannot be retrieved again.",
    }


@router.get("")
async def get_api_keys(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    keys = list_api_keys(db, user.id)
    return [
        {
            "id": k.id,
            "key_prefix": k.key_prefix,
            "label": k.label,
            "usage_count": k.usage_count,
            "last_used_at": k.last_used_at,
            "created_at": k.created_at,
        }
        for k in keys
    ]


@router.delete("/{key_id}")
async def delete_api_key(
    key_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ok = revoke_api_key(db, user.id, key_id)
    if not ok:
        raise HTTPException(status_code=404, detail="API key not found")
    return {"status": "revoked"}
