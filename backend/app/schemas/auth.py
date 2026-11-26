from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, field_validator
import re

class ClinicRegisterRequest(BaseModel):
    clinic_name: str = Field(..., min_length=2, max_length=255)
    clinic_type: str = Field("General Practice", max_length=100)
    admin_name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=20)
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)
    address: str = Field("", max_length=255)
    city: str = Field("", max_length=100)
    state: str = Field("", max_length=100)
    country: str = Field("India", max_length=100)
    timezone: str = Field("Asia/Kolkata", max_length=50)
    terms_accepted: bool = Field(..., description="Must accept terms and privacy policy")

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, values):
        if "password" in values.data and v != values.data["password"]:
            raise ValueError("Passwords do not match")
        return v

    @field_validator("terms_accepted")
    @classmethod
    def terms_must_be_accepted(cls, v):
        if not v:
            raise ValueError("You must accept the terms of service and privacy policy")
        return v

class VerifyRequest(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=4, max_length=10)

class ResendVerificationRequest(BaseModel):
    email: EmailStr

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    clinic_id: Optional[str] = None
    clinic_slug: Optional[str] = None
    admin_id: Optional[str] = None
    admin_name: Optional[str] = None
    role: str = "ADMIN"
    onboarding_completed: bool = False

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class PlatformLoginRequest(BaseModel):
    email: EmailStr
    password: str
