"""
Cross-references a sender's email against HaveIBeenPwned's breach database.
Gracefully no-ops if no API key is configured — HIBP requires a paid key as
of 2024, so this is an optional supplementary signal, never a hard
requirement for the core prediction flow.
"""
import logging
from typing import Optional

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

HIBP_URL = "https://haveibeenpwned.com/api/v3/breachedaccount/{email}"


async def check_email_breaches(email: Optional[str]) -> Optional[dict]:
    settings = get_settings()
    if not settings.HIBP_API_KEY or not email:
        return None

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                HIBP_URL.format(email=email),
                headers={"hibp-api-key": settings.HIBP_API_KEY, "user-agent": "spamshield-ai"},
                params={"truncateResponse": "true"},
            )
            if resp.status_code == 404:
                return {"checked": True, "breach_count": 0, "breaches": []}
            resp.raise_for_status()
            data = resp.json()
    except Exception:
        logger.exception("HIBP breach check failed; continuing without it")
        return None

    breach_names = [b.get("Name") for b in data if b.get("Name")]
    return {
        "checked": True,
        "breach_count": len(breach_names),
        "breaches": breach_names,
    }
