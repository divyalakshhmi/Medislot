import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy import String, Boolean, Integer, Text, ForeignKey, JSON, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, get_utc_now

class Clinic(Base, TimestampMixin):
    __tablename__ = "clinics"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    clinic_type: Mapped[str] = mapped_column(String(100), default="General", nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    email: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    address: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    city: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    state: Mapped[str] = mapped_column(String(100), default="", nullable=False)
    country: Mapped[str] = mapped_column(String(100), default="India", nullable=False)
    timezone: Mapped[str] = mapped_column(String(50), default="Asia/Kolkata", nullable=False)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    
    # Status: PENDING_VERIFICATION, ACTIVE, SUSPENDED, DEACTIVATED
    status: Mapped[str] = mapped_column(String(50), default="ACTIVE", index=True, nullable=False)
    # Onboarding Status: INCOMPLETE, COMPLETED
    onboarding_status: Mapped[str] = mapped_column(String(50), default="INCOMPLETE", index=True, nullable=False)

    # Relationships
    admins: Mapped[List["ClinicAdmin"]] = relationship("ClinicAdmin", back_populates="clinic", cascade="all, delete-orphan")
    settings: Mapped[Optional["ClinicSettings"]] = relationship("ClinicSettings", back_populates="clinic", uselist=False, cascade="all, delete-orphan")
    widget: Mapped[Optional["ClinicWidget"]] = relationship("ClinicWidget", back_populates="clinic", uselist=False, cascade="all, delete-orphan")
    integrations: Mapped[List["ClinicIntegration"]] = relationship("ClinicIntegration", back_populates="clinic", cascade="all, delete-orphan")
    onboarding_progress: Mapped[Optional["ClinicOnboardingProgress"]] = relationship("ClinicOnboardingProgress", back_populates="clinic", uselist=False, cascade="all, delete-orphan")

class ClinicAdmin(Base, TimestampMixin):
    __tablename__ = "clinic_admins"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), default="ADMIN", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    clinic: Mapped["Clinic"] = relationship("Clinic", back_populates="admins")

class VerificationRecord(Base):
    __tablename__ = "verification_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), nullable=True)
    admin_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("clinic_admins.id", ondelete="CASCADE"), nullable=True)
    target: Mapped[str] = mapped_column(String(255), index=True, nullable=False) # email or phone
    verification_type: Mapped[str] = mapped_column(String(20), default="EMAIL", nullable=False)
    code_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    attempts_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=get_utc_now, nullable=False)

class ClinicSettings(Base, TimestampMixin):
    __tablename__ = "clinic_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), unique=True, index=True, nullable=False)
    booking_lead_time_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    max_booking_horizon_days: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    cancellation_notice_hours: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    auto_confirm: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    payment_required: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    default_currency: Mapped[str] = mapped_column(String(10), default="INR", nullable=False)
    notification_preferences: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)

    clinic: Mapped["Clinic"] = relationship("Clinic", back_populates="settings")

class ClinicWidget(Base, TimestampMixin):
    __tablename__ = "clinic_widgets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), unique=True, index=True, nullable=False)
    widget_key: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    assistant_name: Mapped[str] = mapped_column(String(100), default="MediSlot Assistant", nullable=False)
    welcome_message: Mapped[str] = mapped_column(Text, default="Hello! How can I help you book an appointment today?", nullable=False)
    theme_color: Mapped[str] = mapped_column(String(20), default="#0284c7", nullable=False)
    position: Mapped[str] = mapped_column(String(20), default="bottom-right", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    allowed_domains: Mapped[str] = mapped_column(String(500), default="*", nullable=False)

    clinic: Mapped["Clinic"] = relationship("Clinic", back_populates="widget")

class ClinicIntegration(Base, TimestampMixin):
    __tablename__ = "clinic_integrations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), index=True, nullable=False)
    # MEDISLOT, GOOGLE_CALENDAR, MOCK_CLINIC_REST
    provider: Mapped[str] = mapped_column(String(50), default="MEDISLOT", nullable=False)
    # NOT_CONFIGURED, CONNECTED, ERROR
    status: Mapped[str] = mapped_column(String(50), default="CONNECTED", nullable=False)
    config_data: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    last_synced_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    clinic: Mapped["Clinic"] = relationship("Clinic", back_populates="integrations")

class ClinicOnboardingProgress(Base, TimestampMixin):
    __tablename__ = "clinic_onboarding_progress"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), unique=True, index=True, nullable=False)
    current_step: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    completed_steps: Mapped[List[int]] = mapped_column(JSON, default=list, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    clinic: Mapped["Clinic"] = relationship("Clinic", back_populates="onboarding_progress")

class RefreshSession(Base):
    __tablename__ = "refresh_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    user_type: Mapped[str] = mapped_column(String(20), default="CLINIC_ADMIN", nullable=False) # PLATFORM_ADMIN or CLINIC_ADMIN
    token_hash: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=get_utc_now, nullable=False)
