from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class ClinicOut(BaseModel):
    id: str
    name: str
    slug: str
    clinic_type: str
    description: Optional[str] = None
    phone: str
    email: str
    address: str
    city: str
    state: str
    country: str
    timezone: str
    logo_url: Optional[str] = None
    website: Optional[str] = None
    status: str
    onboarding_status: str
    created_at: datetime

    model_config = {"from_attributes": True}

class ClinicProfileUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    clinic_type: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    timezone: Optional[str] = None
    logo_url: Optional[str] = None
    website: Optional[str] = None

class ClinicSettingsUpdate(BaseModel):
    booking_lead_time_minutes: Optional[int] = Field(None, ge=0)
    max_booking_horizon_days: Optional[int] = Field(None, ge=1, le=365)
    cancellation_notice_hours: Optional[int] = Field(None, ge=0)
    auto_confirm: Optional[bool] = None
    payment_required: Optional[bool] = None
    default_currency: Optional[str] = None
    notification_preferences: Optional[Dict[str, Any]] = None

class ClinicWidgetUpdate(BaseModel):
    assistant_name: Optional[str] = None
    welcome_message: Optional[str] = None
    theme_color: Optional[str] = None
    position: Optional[str] = None
    is_active: Optional[bool] = None
    allowed_domains: Optional[str] = None

class OnboardingUpdate(BaseModel):
    step: int
    completed: bool = True
