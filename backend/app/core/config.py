from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator
import os

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Application
    APP_NAME: str = "MediSlot"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    BACKEND_URL: str = "http://localhost:8000"
    FRONTEND_URL: str = "http://localhost:5173"
    WIDGET_URL: str = "http://localhost:5174"
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174,http://localhost:8000,http://127.0.0.1:8000"

    # Database
    DATABASE_URL: str = "postgresql+psycopg://medislot:medislot_secret_pwd@localhost:5432/medislot"
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    DB_POOL_TIMEOUT: int = 30

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if isinstance(v, str):
            # Normalize cloud Postgres URLs (Render/Supabase/Railway) for SQLAlchemy + psycopg 3
            if v.startswith("postgres://"):
                return v.replace("postgres://", "postgresql+psycopg://", 1)
            if v.startswith("postgresql://") and not v.startswith("postgresql+psycopg://"):
                return v.replace("postgresql://", "postgresql+psycopg://", 1)
        return v

    # Security
    JWT_SECRET_KEY: str = "22105ba61aca90459b82ba89f07cfc0331cad3ff77ec566ac39997d956046f0f"
    JWT_REFRESH_SECRET_KEY: str = "78427384c9936235a328d2335046b2e3b78c25565dc9ff7169ceb52752c8cd96"
    SESSION_SECRET_KEY: str = "669866af0b6f7964bb7d827020f6a800ac6104f161c4dc183dd5a85375cc3167"
    ENCRYPTION_KEY: str = "5c15cab3630dce9caf1c13b2f0fb6cc2aa4a25b075347cb0de00ebff3e9a23da"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours for stable session persistence
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Development Simulation Modes
    DEVELOPMENT_VERIFICATION_MODE: bool = True
    DEVELOPMENT_PAYMENT_MODE: bool = True

    # External Integration Placeholders (Optional)
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.1-flash-lite"

    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/v1/clinic/integrations/google/callback"

    TWILIO_ACCOUNT_SID: Optional[str] = None
    TWILIO_AUTH_TOKEN: Optional[str] = None
    TWILIO_VERIFY_SERVICE_SID: Optional[str] = None

    # Fast2SMS (Indian SMS & OTP Gateway)
    FAST2SMS_API_KEY: Optional[str] = None
    FAST2SMS_ROUTE: str = "otp"
    FAST2SMS_SENDER_ID: str = "FSTSMS"

    RAZORPAY_KEY_ID: Optional[str] = None
    RAZORPAY_KEY_SECRET: Optional[str] = None
    RAZORPAY_WEBHOOK_SECRET: Optional[str] = None

    EMAIL_PROVIDER_API_KEY: Optional[str] = None
    EMAIL_FROM_ADDRESS: str = "noreply@medislot.com"

    STORAGE_PROVIDER: str = "local"
    STORAGE_ACCESS_KEY: Optional[str] = None
    STORAGE_SECRET_KEY: Optional[str] = None
    STORAGE_BUCKET: Optional[str] = None

    @property
    def cors_origins(self) -> List[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]

settings = Settings()
