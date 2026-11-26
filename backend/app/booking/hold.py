from typing import Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from app.core.database import get_utc_now
from app.models.appointment import SlotHold, Appointment
from app.models.doctor import Doctor
from app.models.service import Service

def hold_slot_transactional(
    db: Session,
    clinic_id: str,
    doctor_id: str,
    service_id: str,
    slot_start: datetime,
    session_id: Optional[str] = None,
    patient_phone: Optional[str] = None
) -> Dict[str, Any]:
    """
    CRITICAL: 5-MINUTE SLOT HOLD WITH CONCURRENCY LOCK (Parts 10.2 & 10.3)
    Atomically re-checks availability and acquires a temporary reservation.
    Prevents double booking using database transactions.
    """
    now = get_utc_now()
    
    # 1. Clean expired holds first
    db.query(SlotHold).filter(
        SlotHold.clinic_id == clinic_id,
        SlotHold.status == "HELD",
        SlotHold.expires_at <= now
    ).update({"status": "EXPIRED"})
    db.flush()

    # 2. Get service to determine slot_end
    service = db.query(Service).filter(Service.id == service_id, Service.clinic_id == clinic_id).first()
    if not service:
        raise ValueError("Service not found in this clinic")

    slot_end = slot_start + timedelta(minutes=service.duration_minutes)

    # 3. Transactional check for conflicting existing appointments
    conflicting_appt = db.query(Appointment).filter(
        Appointment.clinic_id == clinic_id,
        Appointment.doctor_id == doctor_id,
        Appointment.status.in_(["CONFIRMED", "PENDING_VERIFICATION", "PENDING_PAYMENT", "HOLD"]),
        Appointment.start_time < slot_end,
        Appointment.end_time > slot_start
    ).with_for_update().first()

    if conflicting_appt:
        raise ValueError("This time slot has just been booked by another patient.")

    # 4. Transactional check for conflicting active holds
    conflicting_hold = db.query(SlotHold).filter(
        SlotHold.clinic_id == clinic_id,
        SlotHold.doctor_id == doctor_id,
        SlotHold.status == "HELD",
        SlotHold.expires_at > now,
        SlotHold.slot_start < slot_end,
        SlotHold.slot_end > slot_start
    ).with_for_update().first()

    if conflicting_hold:
        if session_id and conflicting_hold.session_id == session_id:
            # Re-using the same session's active hold
            conflicting_hold.expires_at = now + timedelta(minutes=5)
            db.commit()
            return {
                "hold_id": conflicting_hold.id,
                "expires_at": conflicting_hold.expires_at.isoformat(),
                "slot_start": slot_start.isoformat(),
                "slot_end": slot_end.isoformat(),
                "duration_minutes": service.duration_minutes
            }
        raise ValueError("This time slot is currently being held by another patient. Please choose another time.")

    # 5. Acquire 5-minute hold
    expires_at = now + timedelta(minutes=5)
    hold = SlotHold(
        clinic_id=clinic_id,
        doctor_id=doctor_id,
        service_id=service_id,
        slot_start=slot_start,
        slot_end=slot_end,
        session_id=session_id,
        patient_phone=patient_phone,
        status="HELD",
        expires_at=expires_at
    )
    db.add(hold)
    db.commit()
    db.refresh(hold)

    return {
        "hold_id": hold.id,
        "expires_at": hold.expires_at.isoformat(),
        "slot_start": slot_start.isoformat(),
        "slot_end": slot_end.isoformat(),
        "duration_minutes": service.duration_minutes
    }

def release_slot_hold(db: Session, hold_id: str, clinic_id: str) -> bool:
    hold = db.query(SlotHold).filter(
        SlotHold.id == hold_id,
        SlotHold.clinic_id == clinic_id
    ).first()
    if hold and hold.status == "HELD":
        hold.status = "RELEASED"
        db.commit()
        return True
    return False
