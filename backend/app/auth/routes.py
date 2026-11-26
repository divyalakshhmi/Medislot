import re
import secrets
from datetime import datetime, timezone, timedelta
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db, get_utc_now
from app.core.config import settings
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.models.clinic import (
    Clinic,
    ClinicAdmin,
    VerificationRecord,
    ClinicSettings,
    ClinicWidget,
    ClinicIntegration,
    ClinicOnboardingProgress,
    RefreshSession,
)
from app.models.platform_admin import PlatformAdmin
from app.models.audit import AuditLog
from app.schemas.auth import (
    ClinicRegisterRequest,
    VerifyRequest,
    ResendVerificationRequest,
    LoginRequest,
    TokenResponse,
    RefreshTokenRequest,
    PlatformLoginRequest,
)
from app.auth.deps import get_current_clinic_admin

router = APIRouter(prefix="/auth", tags=["Authentication & Registration"])

def generate_slug(name: str, db: Session) -> str:
    base_slug = re.sub(r"[^a-zA-Z0-9]+", "-", name.lower()).strip("-")
    if not base_slug:
        base_slug = "clinic"
    slug = base_slug
    counter = 1
    while db.query(Clinic).filter(Clinic.slug == slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1
    return slug

def generate_widget_key() -> str:
    return f"mwk_{secrets.token_hex(16)}"

def generate_verification_code() -> str:
    # 6-digit numeric verification code
    return f"{secrets.randbelow(900000) + 100000}"

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_clinic(req: ClinicRegisterRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    # 1. Check for existing admin email
    existing_admin = db.query(ClinicAdmin).filter(ClinicAdmin.email == req.email.lower()).first()
    if existing_admin:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An administrator with this email address already exists."
        )

    # 2. Database transaction for atomic registration
    try:
        slug = generate_slug(req.clinic_name, db)
        widget_key = generate_widget_key()

        clinic = Clinic(
            name=req.clinic_name.strip(),
            slug=slug,
            clinic_type=req.clinic_type.strip(),
            phone=req.phone.strip(),
            email=req.email.lower().strip(),
            address=req.address.strip(),
            city=req.city.strip(),
            state=req.state.strip(),
            country=req.country.strip(),
            timezone=req.timezone.strip() or "Asia/Kolkata",
            status="PENDING_VERIFICATION",
            onboarding_status="INCOMPLETE"
        )
        db.add(clinic)
        db.flush()

        hashed_pwd = hash_password(req.password)
        admin = ClinicAdmin(
            clinic_id=clinic.id,
            full_name=req.admin_name.strip(),
            email=req.email.lower().strip(),
            phone=req.phone.strip(),
            hashed_password=hashed_pwd,
            role="ADMIN",
            is_active=True,
            is_verified=False
        )
        db.add(admin)
        db.flush()

        # Create default clinic configurations
        default_settings = ClinicSettings(clinic_id=clinic.id)
        db.add(default_settings)

        widget = ClinicWidget(
            clinic_id=clinic.id,
            widget_key=widget_key,
            assistant_name=f"{clinic.name} Assistant",
            welcome_message=f"Welcome to {clinic.name}! How may I help you book an appointment today?"
        )
        db.add(widget)

        integration = ClinicIntegration(
            clinic_id=clinic.id,
            provider="MEDISLOT",
            status="CONNECTED",
            config_data={"type": "postgres_managed"}
        )
        db.add(integration)

        onboarding = ClinicOnboardingProgress(
            clinic_id=clinic.id,
            current_step=1,
            completed_steps=[],
            is_completed=False
        )
        db.add(onboarding)

        # Verification code
        code = generate_verification_code()
        expires_at = get_utc_now() + timedelta(minutes=10)
        verification = VerificationRecord(
            clinic_id=clinic.id,
            admin_id=admin.id,
            target=req.email.lower().strip(),
            verification_type="EMAIL",
            code_hash=hash_password(code),
            expires_at=expires_at,
            attempts_count=0
        )
        db.add(verification)

        # Audit log
        audit = AuditLog(
            clinic_id=clinic.id,
            actor_type="CLINIC_ADMIN",
            actor_id=admin.id,
            action="CLINIC_REGISTERED",
            target_type="Clinic",
            target_id=clinic.id,
            details={"clinic_name": clinic.name, "slug": slug}
        )
        db.add(audit)

        db.commit()

        # Response details - include development verification code if simulator mode is on
        res = {
            "message": "Clinic registered successfully. Please verify your account.",
            "clinic_id": clinic.id,
            "clinic_slug": clinic.slug,
            "admin_email": admin.email,
            "requires_verification": True,
            "verification_mode": "DEVELOPMENT" if settings.DEVELOPMENT_VERIFICATION_MODE else "PRODUCTION"
        }
        if settings.DEVELOPMENT_VERIFICATION_MODE:
            res["dev_verification_code"] = code
        return res

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )

@router.post("/verify")
def verify_clinic(req: VerifyRequest, db: Session = Depends(get_db)) -> TokenResponse:
    admin = db.query(ClinicAdmin).filter(ClinicAdmin.email == req.email.lower().strip()).first()
    if not admin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Administrator not found.")

    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    if not clinic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Clinic not found.")

    # Find active verification record
    record = db.query(VerificationRecord).filter(
        VerificationRecord.target == req.email.lower().strip(),
        VerificationRecord.verified_at.is_(None)
    ).order_by(VerificationRecord.created_at.desc()).first()

    if not record:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active verification code found.")

    if get_utc_now() > record.expires_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Verification code has expired.")

    if record.attempts_count >= 5:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many failed attempts. Request a new code.")

    # In development mode, "123456" is also accepted as a standard fallback code
    code_matches = False
    if settings.DEVELOPMENT_VERIFICATION_MODE and req.code.strip() == "123456":
        code_matches = True
    else:
        code_matches = verify_password(req.code.strip(), record.code_hash)

    if not code_matches:
        record.attempts_count += 1
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification code.")

    # Mark verified
    record.verified_at = get_utc_now()
    admin.is_verified = True
    clinic.status = "ACTIVE"
    db.commit()

    # Issue auth tokens immediately so clinic admin lands directly on onboarding wizard
    access_token = create_access_token({
        "sub": admin.id,
        "clinic_id": clinic.id,
        "role": admin.role,
        "email": admin.email
    })
    refresh_token = create_refresh_token({
        "sub": admin.id,
        "clinic_id": clinic.id,
        "role": admin.role
    })

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        clinic_id=clinic.id,
        clinic_slug=clinic.slug,
        admin_id=admin.id,
        admin_name=admin.full_name,
        role=admin.role,
        onboarding_completed=clinic.onboarding_status == "COMPLETED"
    )

@router.post("/resend-code")
def resend_verification(req: ResendVerificationRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    admin = db.query(ClinicAdmin).filter(ClinicAdmin.email == req.email.lower().strip()).first()
    if not admin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Administrator not found.")

    # Check cooldown (60s)
    last_record = db.query(VerificationRecord).filter(
        VerificationRecord.target == req.email.lower().strip()
    ).order_by(VerificationRecord.created_at.desc()).first()

    if last_record and (get_utc_now() - last_record.created_at).total_seconds() < 60:
        remaining = 60 - int((get_utc_now() - last_record.created_at).total_seconds())
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Please wait {remaining} seconds before requesting another code."
        )

    code = generate_verification_code()
    expires_at = get_utc_now() + timedelta(minutes=10)
    record = VerificationRecord(
        clinic_id=admin.clinic_id,
        admin_id=admin.id,
        target=admin.email,
        verification_type="EMAIL",
        code_hash=hash_password(code),
        expires_at=expires_at,
        attempts_count=0
    )
    db.add(record)
    db.commit()

    res = {
        "message": "New verification code generated.",
        "expires_in_minutes": 10,
        "mode": "DEVELOPMENT" if settings.DEVELOPMENT_VERIFICATION_MODE else "PRODUCTION"
    }
    if settings.DEVELOPMENT_VERIFICATION_MODE:
        res["dev_verification_code"] = code
    return res

@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    admin = db.query(ClinicAdmin).filter(ClinicAdmin.email == req.email.lower().strip()).first()
    if not admin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not verify_password(req.password, admin.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not admin.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled.")

    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    if not clinic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Associated clinic not found.")

    if clinic.status in ["SUSPENDED", "DEACTIVATED"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Clinic account is currently {clinic.status.lower()}. Please contact support."
        )

    access_token = create_access_token({
        "sub": admin.id,
        "clinic_id": clinic.id,
        "role": admin.role,
        "email": admin.email
    })
    refresh_token = create_refresh_token({
        "sub": admin.id,
        "clinic_id": clinic.id,
        "role": admin.role
    })

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        clinic_id=clinic.id,
        clinic_slug=clinic.slug,
        admin_id=admin.id,
        admin_name=admin.full_name,
        role=admin.role,
        onboarding_completed=clinic.onboarding_status == "COMPLETED"
    )

@router.post("/refresh")
def refresh_token(req: RefreshTokenRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    try:
        payload = decode_token(req.refresh_token, is_refresh=True)
        admin_id = payload.get("sub")
        clinic_id = payload.get("clinic_id")
        role = payload.get("role", "ADMIN")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token.")

    admin = db.query(ClinicAdmin).filter(ClinicAdmin.id == admin_id, ClinicAdmin.is_active == True).first()
    if not admin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User inactive or not found.")

    new_access_token = create_access_token({
        "sub": admin.id,
        "clinic_id": clinic_id,
        "role": role,
        "email": admin.email
    })
    return {
        "access_token": new_access_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }

@router.get("/me")
def get_current_user(admin: ClinicAdmin = Depends(get_current_clinic_admin), db: Session = Depends(get_db)) -> Dict[str, Any]:
    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    widget = db.query(ClinicWidget).filter(ClinicWidget.clinic_id == admin.clinic_id).first()
    return {
        "admin_id": admin.id,
        "full_name": admin.full_name,
        "email": admin.email,
        "role": admin.role,
        "clinic": {
            "id": clinic.id,
            "name": clinic.name,
            "slug": clinic.slug,
            "status": clinic.status,
            "onboarding_status": clinic.onboarding_status,
            "timezone": clinic.timezone,
            "widget_key": widget.widget_key if widget else None
        }
    }
