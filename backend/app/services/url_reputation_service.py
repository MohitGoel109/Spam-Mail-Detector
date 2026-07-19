"""
Cross-references URLs found in an email against Google Safe Browsing.
Gracefully no-ops (returns None) if no API key is configured, or if the
request fails for any reason — this is a supplementary signal, not a
required one, and should never break the core prediction flow.
"""
import logging
from typing import Optional

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

SAFE_BROWSING_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find"

THREAT_TYPES = [
    "MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION",
]


async def check_url_reputation(urls: list[str]) -> Optional[dict]:
    settings = get_settings()
    if not settings.SAFE_BROWSING_API_KEY or not urls:
        return None

    body = {
        "client": {"clientId": "spamshield-ai", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": THREAT_TYPES,
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": u} for u in urls[:20]],  # API caps entries per request
        },
    }

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                SAFE_BROWSING_URL,
                params={"key": settings.SAFE_BROWSING_API_KEY},
                json=body,
            )
            resp.raise_for_status()
            data = resp.json()
    except Exception:
        logger.exception("Safe Browsing check failed; continuing without it")
        return None

    matches = data.get("matches", [])
    flagged_urls = list({m["threat"]["url"] for m in matches})
    return {
        "checked": True,
        "flagged_count": len(flagged_urls),
        "flagged_urls": flagged_urls,
        "threat_types": list({m.get("threatType") for m in matches}),
    }
