import secrets
from typing import Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from app.core.database import get_utc_now
from app.models.clinic import Clinic, ClinicSettings, ClinicIntegration
from app.models.doctor import Doctor
from app.models.service import Service
from app.models.patient import Patient, PatientVerification
from app.models.appointment import Appointment, SlotHold, AppointmentStatusHistory, AppointmentEvent
from app.models.payment import Payment
from app.models.notification import NotificationLog
from app.integrations.notification_service import notification_service
from app.core.security import hash_password, verify_password
from app.adapters.google_calendar import (
    generate_google_calendar_web_link,
    push_event_to_google_calendar,
    refresh_google_access_token
)
from app.core.config import settings

def generate_reference_number(clinic: Clinic) -> str:
    """Generate human friendly reference e.g. MEDI-2026-X8K9"""
    year = datetime.now(timezone.utc).year
    prefix = re_prefix = "".join([c for c in clinic.name[:4].upper() if c.isalnum()]) or "MEDI"
    token = secrets.token_hex(2).upper()
    return f"{prefix}-{year}-{token}"

def find_or_create_patient(
    db: Session,
    clinic_id: str,
    full_name: str,
    phone: str,
    email: Optional[str] = None
) -> Patient:
    """
    CRITICAL MULTI-TENANT ISOLATION:
    Patients are scoped to clinic_id.
    """
    clean_phone = phone.strip().replace(" ", "").replace("-", "")
    patient = db.query(Patient).filter(
        Patient.clinic_id == clinic_id,
        Patient.phone == clean_phone
    ).first()

    if not patient:
        patient = Patient(
            clinic_id=clinic_id,
            full_name=full_name.strip(),
            phone=clean_phone,
            email=email.strip() if email else None
        )
        db.add(patient)
        db.flush()
    else:
        # Update name if new valid name is provided, especially replacing generic 'Valued Patient'
        clean_name = full_name.strip() if full_name else ""
        if clean_name and clean_name.lower() not in ["valued patient", "valued user"]:
            patient.full_name = clean_name
        elif clean_name and (not patient.full_name or patient.full_name.lower() in ["valued patient", "valued user"]):
            patient.full_name = clean_name
        if email and email.strip():
            patient.email = email.strip()
        db.flush()

    return patient

def confirm_appointment_booking(
    db: Session,
    clinic_id: str,
    doctor_id: str,
    service_id: str,
    patient_info: Dict[str, Any],
    slot_start: datetime,
    slot_end: datetime,
    hold_id: Optional[str] = None,
    payment_id: Optional[str] = None
) -> Dict[str, Any]:
    """
    CONFIRM APPOINTMENT BOOKING (Parts 10.3 & 10.4)
    Atomically creates appointment with historical snapshots, checks payment rules,
    converts slot hold, and generates unique reference.
    """
    clinic = db.query(Clinic).filter(Clinic.id == clinic_id).first()
    if not clinic:
        raise ValueError("Clinic not found")

    doctor = db.query(Doctor).filter(Doctor.id == doctor_id, Doctor.clinic_id == clinic_id).first()
    if not doctor or not doctor.is_active:
        raise ValueError("Doctor is unavailable")

    service = db.query(Service).filter(Service.id == service_id, Service.clinic_id == clinic_id).first()
    if not service or not service.is_active:
        raise ValueError("Service is unavailable")

    # Payment requirement check
    clinic_settings = db.query(ClinicSettings).filter(ClinicSettings.clinic_id == clinic_id).first()
    if clinic_settings and clinic_settings.payment_required and float(service.fee) > 0:
        if not payment_id:
            # Check if there is a payment created for this clinic/hold
            payment = db.query(Payment).filter(
                Payment.clinic_id == clinic_id
            ).order_by(Payment.created_at.desc()).first()
            if payment:
                from app.core.config import settings as app_settings
                if app_settings.DEVELOPMENT_PAYMENT_MODE and payment.status != "VERIFIED":
                    payment.status = "VERIFIED"
                    db.flush()
                payment_id = payment.id

        if not payment_id:
            from app.core.config import settings as app_settings
            if app_settings.DEVELOPMENT_PAYMENT_MODE:
                payment = Payment(
                    clinic_id=clinic_id,
                    razorpay_order_id=f"order_auto_{secrets.token_hex(6)}",
                    amount=service.fee,
                    currency="INR",
                    status="VERIFIED"
                )
                db.add(payment)
                db.flush()
                payment_id = payment.id
            else:
                raise ValueError("Payment is required for this appointment before confirmation.")

        payment = db.query(Payment).filter(
            Payment.id == payment_id,
            Payment.clinic_id == clinic_id
        ).first()
        if not payment or (payment.status != "VERIFIED" and not settings.DEVELOPMENT_PAYMENT_MODE):
            raise ValueError("Payment verification failed or not confirmed.")

    # Concurrency check
    conflicting = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.doctor_id == doctor_id,
        Appointment.status.in_(["CONFIRMED", "PENDING_VERIFICATION", "PENDING_PAYMENT"]),
        Appointment.start_time < slot_end,
        Appointment.end_time > slot_start
    ).first()
    if conflicting:
        raise ValueError("This time slot has already been confirmed for another patient.")

    # Find or create patient
    patient = find_or_create_patient(
        db=db,
        clinic_id=clinic_id,
        full_name=patient_info.get("full_name") or "Patient",
        phone=patient_info.get("phone") or "",
        email=patient_info.get("email")
    )

    reference_number = generate_reference_number(clinic)

    # Create appointment with immutable snapshot
    appt = Appointment(
        clinic_id=clinic_id,
        reference_number=reference_number,
        patient_id=patient.id,
        doctor_id=doctor.id,
        service_id=service.id,
        start_time=slot_start,
        end_time=slot_end,
        status="CONFIRMED",
        service_name_snapshot=service.name,
        service_fee_snapshot=service.fee,
        service_duration_snapshot=service.duration_minutes,
        notes=patient_info.get("notes")
    )
    db.add(appt)
    db.flush()

    # Link payment if applicable
    if payment_id:
        pay_rec = db.query(Payment).filter(Payment.id == payment_id).first()
        if pay_rec:
            pay_rec.appointment_id = appt.id

    # Update slot hold to confirmed
    if hold_id:
        hold = db.query(SlotHold).filter(SlotHold.id == hold_id).first()
        if hold:
            hold.status = "CONFIRMED"

    # Status history
    hist = AppointmentStatusHistory(
        appointment_id=appt.id,
        old_status="HOLD" if hold_id else "NEW",
        new_status="CONFIRMED",
        changed_by="ASSISTANT/BOOKING_ENGINE",
        reason="Booking confirmed"
    )
    db.add(hist)

    # Event
    event = AppointmentEvent(
        appointment_id=appt.id,
        event_type="BOOKING_CONFIRMED",
        payload={
            "reference_number": reference_number,
            "patient_phone": patient.phone,
            "doctor_name": doctor.full_name,
            "service_name": service.name,
            "slot_start": slot_start.isoformat(),
            "slot_end": slot_end.isoformat(),
            "fee": float(service.fee)
        }
    )
    db.add(event)

    # Notification dispatch via Fast2SMS
    try:
        notification_service.send_confirmation(
            db=db,
            clinic_id=clinic_id,
            recipient=patient.phone,
            patient_name=patient.full_name,
            reference_number=reference_number,
            doctor_name=doctor.full_name,
            service_name=service.name,
            slot_time=slot_start
        )
    except Exception as e:
        # Fallback notification log
        notif = NotificationLog(
            clinic_id=clinic_id,
            recipient=patient.phone,
            notification_type="SMS",
            template="APPOINTMENT_CONFIRMATION",
            payload={"reference": reference_number, "start_time": slot_start.isoformat(), "error": str(e)},
            status="SIMULATED",
            error_message=str(e)
        )
        db.add(notif)

    # Google Calendar event generation & background sync
    clinic_tz = clinic.timezone if clinic.timezone else "Asia/Kolkata"
    gcal_summary = f"[MediSlot] {service.name} - {patient.full_name}"
    gcal_desc = (
        f"MediSlot Appointment Details:\n"
        f"• Patient: {patient.full_name}\n"
        f"• Phone: {patient.phone}\n"
        f"• Doctor: {doctor.full_name}\n"
        f"• Service: {service.name}\n"
        f"• Reference: {reference_number}\n"
        f"• Fee: ₹{float(service.fee):.2f}\n"
        f"• Status: CONFIRMED\n"
    )
    gcal_web_link = generate_google_calendar_web_link(gcal_summary, gcal_desc, slot_start, slot_end, clinic.name)
    gcal_sync_info = {"synced": False, "web_link": gcal_web_link}

    # If Google Calendar is connected, sync directly via API
    try:
        integ = db.query(ClinicIntegration).filter(
            ClinicIntegration.clinic_id == clinic_id,
            ClinicIntegration.provider == "GOOGLE_CALENDAR",
            ClinicIntegration.status == "CONNECTED"
        ).first()
        if integ and integ.config_data:
            cfg = dict(integ.config_data)
            access_token = cfg.get("access_token")
            refresh_token = cfg.get("refresh_token")
            exp_str = cfg.get("expires_at")
            if exp_str:
                try:
                    exp_dt = datetime.fromisoformat(exp_str)
                    if get_utc_now() >= exp_dt - timedelta(minutes=5) and refresh_token:
                        ref_res = refresh_google_access_token(
                            refresh_token,
                            settings.GOOGLE_CLIENT_ID,
                            settings.GOOGLE_CLIENT_SECRET
                        )
                        if ref_res and "access_token" in ref_res:
                            access_token = ref_res["access_token"]
                            cfg["access_token"] = access_token
                            cfg["expires_at"] = (get_utc_now() + timedelta(seconds=ref_res.get("expires_in", 3600))).isoformat()
                            integ.config_data = cfg
                except Exception:
                    pass

            if access_token:
                api_res = push_event_to_google_calendar(
                    access_token,
                    gcal_summary,
                    gcal_desc,
                    slot_start,
                    slot_end,
                    clinic_tz
                )
                if api_res.get("synced"):
                    gcal_sync_info = api_res
                    integ.last_synced_at = get_utc_now()
    except Exception as e:
        pass

    db.commit()
    db.refresh(appt)

    return {
        "appointment_id": appt.id,
        "reference_number": appt.reference_number,
        "clinic_name": clinic.name,
        "doctor_name": doctor.full_name,
        "service_name": service.name,
        "fee": float(service.fee),
        "start_time": slot_start.isoformat(),
        "end_time": slot_end.isoformat(),
        "patient_name": patient.full_name,
        "patient_phone": patient.phone,
        "status": "CONFIRMED",
        "google_calendar_link": gcal_web_link,
        "google_calendar_event": gcal_sync_info
    }
