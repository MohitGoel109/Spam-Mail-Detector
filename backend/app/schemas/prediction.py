from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class PredictRequest(BaseModel):
    email_text: str = Field(..., min_length=1, max_length=50_000)
    sender_email: Optional[str] = None

    @field_validator("email_text")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("email_text cannot be blank")
        return v


class Contributor(BaseModel):
    term: str
    weight: float
    direction: str  # "spam" | "safe"


class PredictResponse(BaseModel):
    id: str
    filename: Optional[str] = None
    prediction: str
    confidence: float
    spam_probability: float
    category: str
    suspicious_keywords: list[str]
    suspicious_urls: list[str]
    num_links: int
    model_version: str
    top_contributors: list[Contributor] = []
    url_reputation: Optional[dict] = None
    breach_check: Optional[dict] = None
    scanned_at: datetime


class BatchPredictResponse(BaseModel):
    results: list[PredictResponse]
    failed: list[dict] = []  # [{filename, error}]
    scans_remaining_today: Optional[int] = None
