import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, api_keys, auth, dashboard, history, predict, rescan
from app.core.config import get_settings
from app.core.error_handlers import register_error_handlers
from app.core.rate_limit import RateLimitMiddleware
from app.database.session import Base, SessionLocal, engine
from app.ml import predictor as predictor_module
from app.ml.predictor import SpamPredictor
from app.services.rescan_service import process_due_rescans

settings = get_settings()
logging.basicConfig(level=logging.INFO if settings.ENV == "production" else logging.DEBUG)
logger = logging.getLogger(__name__)

_rescan_task: Optional[asyncio.Task] = None


async def _rescan_loop():
    """Background loop: periodically checks for due scheduled rescans and
    processes them. Self-contained — no external cron/task queue needed."""
    while True:
        try:
            await asyncio.sleep(settings.RESCAN_POLL_INTERVAL_SECONDS)
            db = SessionLocal()
            try:
                count = await process_due_rescans(db)
                if count:
                    logger.info("Processed %d scheduled rescan(s)", count)
            finally:
                db.close()
        except asyncio.CancelledError:
            break
        except Exception:
            logger.exception("Error in rescan background loop")


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _rescan_task
    logger.info("Starting %s (%s)", settings.APP_NAME, settings.ENV)

    Base.metadata.create_all(bind=engine)
    logger.info("Database tables ready (%s)", settings.DATABASE_URL)

    predictor_module.predictor = SpamPredictor(
        model_path=settings.MODEL_PATH,
        vectorizer_path=settings.VECTORIZER_PATH,
        model_version=settings.MODEL_VERSION,
    )
    try:
        predictor_module.predictor.load()
    except FileNotFoundError:
        logger.error(
            "Model artifacts missing — /api/v1/predict will return 503 until "
            "you run `python model/train.py` and set MODEL_PATH/VECTORIZER_PATH."
        )

    _rescan_task = asyncio.create_task(_rescan_loop())

    yield

    if _rescan_task:
        _rescan_task.cancel()
    logger.info("Shutting down %s", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware, requests_per_minute=settings.RATE_LIMIT_PER_MINUTE)

register_error_handlers(app)

app.include_router(auth.router)
app.include_router(predict.router)
app.include_router(history.router)
app.include_router(dashboard.router)
app.include_router(admin.router)
app.include_router(api_keys.router)
app.include_router(rescan.router)


@app.get("/health", tags=["system"])
async def health_check():
    ready = predictor_module.predictor is not None and predictor_module.predictor.is_ready
    return {
        "status": "ok" if ready else "degraded",
        "model_loaded": ready,
        "version": settings.APP_VERSION,
        "database": "sqlite (self-contained)",
    }


@app.get("/", tags=["system"])
async def root():
    return {"message": f"{settings.APP_NAME} is running. See /docs for API reference."}
