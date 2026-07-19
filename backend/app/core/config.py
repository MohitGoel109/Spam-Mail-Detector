from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    APP_NAME: str = "SpamShield AI"
    APP_VERSION: str = "3.0.0"
    ENV: str = "development"

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000"

    # Database (self-contained SQLite file, no external service)
    DATABASE_URL: str = "sqlite:///./spamshield.db"

    # Auth
    JWT_SECRET: str = "change-me-in-production-use-a-long-random-string"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Login attempt limiting (brute-force protection)
    MAX_LOGIN_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15

    # ML model artifacts
    MODEL_PATH: str = "../model/spam_model.pkl"
    VECTORIZER_PATH: str = "../model/tfidf_vectorizer.pkl"
    MODEL_VERSION: str = "v1.0.0"
    SPAM_THRESHOLD: float = 0.5

    # Uploads
    MAX_UPLOAD_MB: int = 5
    ALLOWED_UPLOAD_EXTENSIONS: str = ".txt,.pdf,.eml"
    MAX_BATCH_FILES: int = 10

    # Rate limiting (per-IP, general API)
    RATE_LIMIT_PER_MINUTE: int = 30
    # Daily scan quota per user, shown in the UI as "scans remaining today"
    DAILY_SCAN_QUOTA: int = 50

    # Privacy
    STORE_RAW_EMAIL_TEXT: bool = False

    # URL reputation (Google Safe Browsing). Leave blank to disable the check
    # gracefully (feature no-ops instead of failing) — get a free key at
    # https://developers.google.com/safe-browsing/v4/get-started
    SAFE_BROWSING_API_KEY: str = ""

    # Breach check (HaveIBeenPwned). Leave blank to disable gracefully — HIBP
    # requires a paid API key as of 2024: https://haveibeenpwned.com/API/Key
    HIBP_API_KEY: str = ""

    # Scheduled re-scans: background loop checks for due rescans this often
    RESCAN_POLL_INTERVAL_SECONDS: int = 60

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    @property
    def allowed_extensions(self) -> list[str]:
        return [e.strip().lower() for e in self.ALLOWED_UPLOAD_EXTENSIONS.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
