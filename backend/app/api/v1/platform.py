from typing import List, Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db, get_utc_now
from app.core.security import hash_password, verify_password, create_access_token
from app.core.config import settings
from app.models.platform_admin import PlatformAdmin
from app.models.clinic import Clinic, ClinicAdmin, ClinicIntegration, ClinicOnboardingProgress
from app.models.appointment import Appointment
from app.models.patient import Patient
from app.schemas.auth import PlatformLoginRequest
from app.auth.deps import get_current_platform_admin
from pydantic import BaseModel

router = APIRouter(prefix="/platform", tags=["Platform Administrator Portal"])

class StatusUpdate(BaseModel):
    status: str # ACTIVE, SUSPENDED, DEACTIVATED

@router.post("/auth/login")
def platform_login(req: PlatformLoginRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    admin = db.query(PlatformAdmin).filter(PlatformAdmin.email == req.email.lower().strip()).first()
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid platform administrator credentials")

    if not verify_password(req.password, admin.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid platform administrator credentials")

    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Platform administrator account is deactivated")

    access_token = create_access_token({
        "sub": admin.id,
        "role": "PLATFORM_ADMIN",
        "email": admin.email,
        "name": admin.full_name
    })

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "admin": {
            "id": admin.id,
            "full_name": admin.full_name,
            "email": admin.email
        }
    }

@router.get("/dashboard")
def get_platform_dashboard(
    admin: PlatformAdmin = Depends(get_current_platform_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    total_clinics = db.query(Clinic).count()
    active_clinics = db.query(Clinic).filter(Clinic.status == "ACTIVE").count()
    suspended_clinics = db.query(Clinic).filter(Clinic.status == "SUSPENDED").count()
    completed_onboarding = db.query(Clinic).filter(Clinic.onboarding_status == "COMPLETED").count()
    total_bookings = db.query(Appointment).count()
    total_patients = db.query(Patient).count()

    # Integration health
    integrations = db.query(
        ClinicIntegration.provider,
        ClinicIntegration.status,
        func.count(ClinicIntegration.id).label("count")
    ).group_by(ClinicIntegration.provider, ClinicIntegration.status).all()

    integration_health = [
        {"provider": i.provider, "status": i.status, "count": i.count}
        for i in integrations
    ]

    # Clinic-wise booking volume analytics
    clinic_bookings_query = db.query(
        Clinic.id,
        Clinic.name,
        Clinic.slug,
        func.count(Appointment.id).label("booking_count")
    ).outerjoin(
        Appointment, Appointment.clinic_id == Clinic.id
    ).group_by(Clinic.id, Clinic.name, Clinic.slug).order_by(func.count(Appointment.id).desc()).limit(8).all()

    clinic_stats = [
        {"name": c.name, "slug": c.slug, "bookings": c.booking_count}
        for c in clinic_bookings_query
    ]

    # Booking status breakdown across platform
    status_counts = db.query(
        Appointment.status,
        func.count(Appointment.id).label("count")
    ).group_by(Appointment.status).all()
    booking_status_breakdown = [
        {"status": s.status, "count": s.count}
        for s in status_counts
    ]

    # Recent cross-tenant platform bookings
    recent_appts = db.query(Appointment).order_by(Appointment.created_at.desc()).limit(8).all()
    recent_bookings = []
    for a in recent_appts:
        c = db.query(Clinic).filter(Clinic.id == a.clinic_id).first()
        recent_bookings.append({
            "id": a.id,
            "reference_number": a.reference_number,
            "clinic_name": c.name if c else "Unknown",
            "service_name": a.service_name_snapshot,
            "fee": float(a.service_fee_snapshot or 0),
            "status": a.status,
            "created_at": a.created_at.isoformat() if a.created_at else None
        })

    return {
        "summary": {
            "total_clinics": total_clinics,
            "active_clinics": active_clinics,
            "suspended_clinics": suspended_clinics,
            "completed_onboarding": completed_onboarding,
            "total_bookings": total_bookings,
            "total_patients": total_patients
        },
        "integration_health": integration_health,
        "clinic_stats": clinic_stats,
        "booking_status_breakdown": booking_status_breakdown,
        "recent_bookings": recent_bookings
    }

@router.get("/clinics")
def list_clinics(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    admin: PlatformAdmin = Depends(get_current_platform_admin),
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    query = db.query(Clinic)

    if status:
        query = query.filter(Clinic.status == status.upper())

    if search:
        search_fmt = f"%{search.strip().lower()}%"
        query = query.filter(
            (func.lower(Clinic.name).like(search_fmt)) |
            (func.lower(Clinic.slug).like(search_fmt)) |
            (func.lower(Clinic.email).like(search_fmt)) |
            (Clinic.phone.like(search_fmt))
        )

    clinics = query.order_by(Clinic.created_at.desc()).all()
    res = []
    for c in clinics:
        c_admin = db.query(ClinicAdmin).filter(ClinicAdmin.clinic_id == c.id).first()
        total_bookings = db.query(Appointment).filter(Appointment.clinic_id == c.id).count()
        res.append({
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "clinic_type": c.clinic_type,
            "email": c.email,
            "phone": c.phone,
            "city": c.city,
            "country": c.country,
            "status": c.status,
            "onboarding_status": c.onboarding_status,
            "admin_name": c_admin.full_name if c_admin else "N/A",
            "admin_email": c_admin.email if c_admin else "N/A",
            "total_bookings": total_bookings,
            "created_at": c.created_at.isoformat()
        })
    return res

@router.get("/clinics/{clinic_id}")
def get_clinic_detail(
    clinic_id: str,
    admin: PlatformAdmin = Depends(get_current_platform_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    clinic = db.query(Clinic).filter(Clinic.id == clinic_id).first()
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")

    clinic_admin = db.query(ClinicAdmin).filter(ClinicAdmin.clinic_id == clinic.id).first()
    total_bookings = db.query(Appointment).filter(Appointment.clinic_id == clinic.id).count()
    integrations = db.query(ClinicIntegration).filter(ClinicIntegration.clinic_id == clinic.id).all()

    return {
        "clinic": {
            "id": clinic.id,
            "name": clinic.name,
            "slug": clinic.slug,
            "clinic_type": clinic.clinic_type,
            "email": clinic.email,
            "phone": clinic.phone,
            "address": clinic.address,
            "city": clinic.city,
            "state": clinic.state,
            "country": clinic.country,
            "timezone": clinic.timezone,
            "status": clinic.status,
            "onboarding_status": clinic.onboarding_status,
            "created_at": clinic.created_at.isoformat()
        },
        "administrator": {
            "name": clinic_admin.full_name if clinic_admin else None,
            "email": clinic_admin.email if clinic_admin else None,
            "phone": clinic_admin.phone if clinic_admin else None,
            "is_verified": clinic_admin.is_verified if clinic_admin else False
        },
        "total_bookings": total_bookings,
        "integrations": [{
            "provider": i.provider,
            "status": i.status,
            "last_synced_at": i.last_synced_at.isoformat() if i.last_synced_at else None
        } for i in integrations]
    }

@router.patch("/clinics/{clinic_id}/status")
def update_clinic_status(
    clinic_id: str,
    req: StatusUpdate,
    admin: PlatformAdmin = Depends(get_current_platform_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    valid_statuses = ["ACTIVE", "SUSPENDED", "DEACTIVATED"]
    new_st = req.status.upper()
    if new_st not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of {valid_statuses}")

    clinic = db.query(Clinic).filter(Clinic.id == clinic_id).first()
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")

    clinic.status = new_st
    db.commit()
    return {"message": f"Clinic status updated to {new_st}", "clinic_id": clinic.id, "status": new_st}
