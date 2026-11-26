import secrets
from typing import Dict, Any, List
from datetime import datetime, timezone, timedelta, date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from app.core.database import get_db, get_utc_now
from app.core.config import settings
from app.models.clinic import (
    Clinic,
    ClinicAdmin,
    ClinicSettings,
    ClinicWidget,
    ClinicIntegration,
    ClinicOnboardingProgress,
)
from app.models.doctor import Doctor, DoctorService, DoctorSchedule
from app.models.service import Service
from app.models.patient import Patient
from app.models.appointment import Appointment, SlotHold
from app.schemas.clinic import (
    ClinicOut,
    ClinicProfileUpdate,
    ClinicSettingsUpdate,
    ClinicWidgetUpdate,
    OnboardingUpdate,
)
from app.auth.deps import get_current_clinic_admin

router = APIRouter(prefix="/clinic", tags=["Clinic Portal"])

@router.get("/me", response_model=ClinicOut)
def get_clinic_profile(
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")
    return clinic

@router.patch("/me", response_model=ClinicOut)
def update_clinic_profile(
    req: ClinicProfileUpdate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")

    update_data = req.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(clinic, field, val)

    db.commit()
    db.refresh(clinic)
    return clinic

@router.get("/onboarding")
def get_onboarding_status(
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    onboarding = db.query(ClinicOnboardingProgress).filter(
        ClinicOnboardingProgress.clinic_id == admin.clinic_id
    ).first()
    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    
    # Check completed steps
    doctors_count = db.query(Doctor).filter(Doctor.clinic_id == admin.clinic_id, Doctor.is_active == True).count()
    services_count = db.query(Service).filter(Service.clinic_id == admin.clinic_id, Service.is_active == True).count()
    schedules_count = db.query(DoctorSchedule).filter(DoctorSchedule.clinic_id == admin.clinic_id).count()
    widget = db.query(ClinicWidget).filter(ClinicWidget.clinic_id == admin.clinic_id).first()
    integration = db.query(ClinicIntegration).filter(ClinicIntegration.clinic_id == admin.clinic_id).first()

    return {
        "current_step": onboarding.current_step if onboarding else 1,
        "completed_steps": onboarding.completed_steps if onboarding else [],
        "is_completed": clinic.onboarding_status == "COMPLETED",
        "progress": {
            "profile_completed": bool(clinic.name and clinic.phone and clinic.email),
            "doctors_count": doctors_count,
            "services_count": services_count,
            "schedules_configured": schedules_count > 0,
            "integration_provider": integration.provider if integration else "MEDISLOT",
            "widget_key": widget.widget_key if widget else None
        }
    }

@router.patch("/onboarding")
def update_onboarding_status(
    req: OnboardingUpdate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    onboarding = db.query(ClinicOnboardingProgress).filter(
        ClinicOnboardingProgress.clinic_id == admin.clinic_id
    ).first()
    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()

    if not onboarding:
        onboarding = ClinicOnboardingProgress(
            clinic_id=admin.clinic_id,
            current_step=req.step,
            completed_steps=[]
        )
        db.add(onboarding)

    current_completed = list(onboarding.completed_steps or [])
    if req.completed and req.step not in current_completed:
        current_completed.append(req.step)
        onboarding.completed_steps = sorted(current_completed)

    onboarding.current_step = min(req.step + 1, 8)

    # Step 8 is completion review
    if req.step >= 8 or set([1, 2, 3, 4, 5, 6, 7]).issubset(set(onboarding.completed_steps)):
        onboarding.is_completed = True
        clinic.onboarding_status = "COMPLETED"

    db.commit()
    return {
        "current_step": onboarding.current_step,
        "completed_steps": onboarding.completed_steps,
        "is_completed": clinic.onboarding_status == "COMPLETED"
    }

@router.get("/dashboard")
def get_clinic_dashboard(
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    CRITICAL: All statistics must come from actual database queries strictly scoped to clinic_id.
    Never use hardcoded dashboard numbers.
    """
    clinic_id = admin.clinic_id
    now = get_utc_now()
    today_start = datetime(now.year, now.month, now.day, 0, 0, 0, tzinfo=timezone.utc)
    today_end = today_start + timedelta(days=1)

    # Appointments metrics
    today_appointments = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.start_time >= today_start,
        Appointment.start_time < today_end,
        Appointment.status != "CANCELLED"
    ).count()

    upcoming_appointments = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.start_time >= now,
        Appointment.status.in_(["CONFIRMED", "PENDING_VERIFICATION", "PENDING_PAYMENT"])
    ).count()

    completed_appointments = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.status == "COMPLETED"
    ).count()

    cancelled_appointments = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.status == "CANCELLED"
    ).count()

    pending_appointments = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.status.in_(["HOLD", "PENDING_VERIFICATION", "PENDING_PAYMENT"])
    ).count()

    total_patients = db.query(Patient).filter(Patient.clinic_id == clinic_id).count()
    total_doctors = db.query(Doctor).filter(Doctor.clinic_id == clinic_id, Doctor.is_active == True).count()
    total_services = db.query(Service).filter(Service.clinic_id == clinic_id, Service.is_active == True).count()

    # Doctor-wise appointment stats
    doctor_stats_query = db.query(
        Doctor.id,
        Doctor.full_name,
        func.count(Appointment.id).label("count")
    ).outerjoin(
        Appointment,
        (Appointment.doctor_id == Doctor.id) & (Appointment.clinic_id == clinic_id)
    ).filter(
        Doctor.clinic_id == clinic_id
    ).group_by(Doctor.id, Doctor.full_name).all()

    doctor_stats = [{"doctor_id": d.id, "name": d.full_name, "count": d.count} for d in doctor_stats_query]

    # Service-wise appointment stats
    service_stats_query = db.query(
        Service.id,
        Service.name,
        func.count(Appointment.id).label("count")
    ).outerjoin(
        Appointment,
        (Appointment.service_id == Service.id) & (Appointment.clinic_id == clinic_id)
    ).filter(
        Service.clinic_id == clinic_id
    ).group_by(Service.id, Service.name).all()

    service_stats = [{"service_id": s.id, "name": s.name, "count": s.count} for s in service_stats_query]

    # Recent appointments
    recent_appointments = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id
    ).order_by(Appointment.created_at.desc()).limit(10).all()

    recent_list = []
    for appt in recent_appointments:
        patient = db.query(Patient).filter(Patient.id == appt.patient_id).first()
        doctor = db.query(Doctor).filter(Doctor.id == appt.doctor_id).first()
        recent_list.append({
            "id": appt.id,
            "reference_number": appt.reference_number,
            "patient_name": patient.full_name if patient else "Unknown",
            "patient_phone": patient.phone if patient else "",
            "doctor_name": doctor.full_name if doctor else "Unknown",
            "service_name": appt.service_name_snapshot,
            "start_time": appt.start_time.isoformat(),
            "status": appt.status,
            "fee": float(appt.service_fee_snapshot)
        })

    return {
        "summary": {
            "today_appointments": today_appointments,
            "upcoming_appointments": upcoming_appointments,
            "completed_appointments": completed_appointments,
            "cancelled_appointments": cancelled_appointments,
            "pending_appointments": pending_appointments,
            "total_patients": total_patients,
            "total_doctors": total_doctors,
            "total_services": total_services,
        },
        "doctor_stats": doctor_stats,
        "service_stats": service_stats,
        "recent_appointments": recent_list
    }

@router.get("/settings")
def get_clinic_settings(
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    settings = db.query(ClinicSettings).filter(ClinicSettings.clinic_id == admin.clinic_id).first()
    if not settings:
        settings = ClinicSettings(clinic_id=admin.clinic_id)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return {
        "id": settings.id,
        "booking_lead_time_minutes": settings.booking_lead_time_minutes,
        "max_booking_horizon_days": settings.max_booking_horizon_days,
        "cancellation_notice_hours": settings.cancellation_notice_hours,
        "auto_confirm": settings.auto_confirm,
        "payment_required": settings.payment_required,
        "default_currency": settings.default_currency,
        "notification_preferences": settings.notification_preferences
    }

@router.patch("/settings")
def update_clinic_settings(
    req: ClinicSettingsUpdate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    settings = db.query(ClinicSettings).filter(ClinicSettings.clinic_id == admin.clinic_id).first()
    if not settings:
        settings = ClinicSettings(clinic_id=admin.clinic_id)
        db.add(settings)

    update_data = req.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(settings, field, val)

    db.commit()
    db.refresh(settings)
    return {
        "message": "Settings updated successfully",
        "settings": {
            "booking_lead_time_minutes": settings.booking_lead_time_minutes,
            "max_booking_horizon_days": settings.max_booking_horizon_days,
            "cancellation_notice_hours": settings.cancellation_notice_hours,
            "auto_confirm": settings.auto_confirm,
            "payment_required": settings.payment_required,
            "default_currency": settings.default_currency,
            "notification_preferences": settings.notification_preferences
        }
    }

@router.get("/widget")
def get_clinic_widget(
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    widget = db.query(ClinicWidget).filter(ClinicWidget.clinic_id == admin.clinic_id).first()
    clinic = db.query(Clinic).filter(Clinic.id == admin.clinic_id).first()
    if not widget:
        widget = ClinicWidget(
            clinic_id=admin.clinic_id,
            widget_key=f"mwk_{secrets.token_hex(16)}",
            assistant_name=f"{clinic.name} Assistant",
            welcome_message=f"Welcome to {clinic.name}! How may I help you book an appointment today?"
        )
        db.add(widget)
        db.commit()
        db.refresh(widget)

    return {
        "widget_key": widget.widget_key,
        "assistant_name": widget.assistant_name,
        "welcome_message": widget.welcome_message,
        "theme_color": widget.theme_color,
        "position": widget.position,
        "is_active": widget.is_active,
        "allowed_domains": widget.allowed_domains,
        "embed_code": f'<div id="medislot-widget" data-widget-key="{widget.widget_key}"></div>\n<script src="{settings.BACKEND_URL}/static/widget.js"></script>'
    }

@router.patch("/widget")
def update_clinic_widget(
    req: ClinicWidgetUpdate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    widget = db.query(ClinicWidget).filter(ClinicWidget.clinic_id == admin.clinic_id).first()
    if not widget:
        raise HTTPException(status_code=404, detail="Widget configuration not found")

    update_data = req.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(widget, field, val)

    db.commit()
    db.refresh(widget)
    return {
        "message": "Widget configuration updated",
        "widget_key": widget.widget_key,
        "assistant_name": widget.assistant_name,
        "welcome_message": widget.welcome_message,
        "theme_color": widget.theme_color,
        "position": widget.position,
        "is_active": widget.is_active,
        "allowed_domains": widget.allowed_domains
    }

@router.post("/widget/regenerate-key")
def regenerate_widget_key(
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    widget = db.query(ClinicWidget).filter(ClinicWidget.clinic_id == admin.clinic_id).first()
    if not widget:
        raise HTTPException(status_code=404, detail="Widget not found")

    new_key = f"mwk_{secrets.token_hex(16)}"
    widget.widget_key = new_key
    db.commit()

    return {
        "message": "Widget key regenerated successfully. Please update your website embed tag.",
        "widget_key": new_key,
        "embed_code": f'<div id="medislot-widget" data-widget-key="{new_key}"></div>\n<script src="{settings.BACKEND_URL}/static/widget.js"></script>'
    }
