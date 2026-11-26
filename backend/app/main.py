from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.database import engine
from app.seed import seed_database
from app.auth.routes import router as auth_router
from app.api.v1.clinic import router as clinic_router
from app.api.v1.doctors import router as doctors_router
from app.api.v1.services import router as services_router
from app.api.v1.schedules import router as schedules_router
from app.api.v1.patients import router as patients_router
from app.api.v1.appointments import router as appointments_router
from app.api.v1.integrations import router as integrations_router
from app.api.v1.platform import router as platform_router
from app.api.v1.public import router as public_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("medislot")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing MediSlot Backend...")
    # Seed database if needed
    try:
        seed_database()
    except Exception as e:
        logger.warning(f"Seed note: {e}")

    logger.info(f"Environment: {settings.ENVIRONMENT}")
    logger.info(f"Gemini configured: {bool(settings.GEMINI_API_KEY)}")
    logger.info(f"Twilio configured: {bool(settings.TWILIO_ACCOUNT_SID)}")
    logger.info(f"Razorpay configured: {bool(settings.RAZORPAY_KEY_ID)}")
    logger.info(f"Google OAuth configured: {bool(settings.GOOGLE_CLIENT_ID)}")
    yield
    logger.info("Shutting down MediSlot Backend...")

app = FastAPI(
    title="MediSlot API",
    description="Multi-Tenant AI-Powered Clinic Appointment Booking Platform API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration for dashboard, API clients, and embeddable widgets across any host origin
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_no_cache_for_static(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/static"):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

# Mount static directory for widget script and test embed page
static_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")

# Mount API Routers under /api/v1
app.include_router(auth_router, prefix="/api/v1")
app.include_router(clinic_router, prefix="/api/v1")
app.include_router(doctors_router, prefix="/api/v1")
app.include_router(services_router, prefix="/api/v1")
app.include_router(schedules_router, prefix="/api/v1")
app.include_router(patients_router, prefix="/api/v1")
app.include_router(appointments_router, prefix="/api/v1")
app.include_router(integrations_router, prefix="/api/v1")
app.include_router(platform_router, prefix="/api/v1")
app.include_router(public_router, prefix="/api/v1")

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "database": "connected"
    }

@app.get("/")
def root():
    return {
        "name": "MediSlot API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }
