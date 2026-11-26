from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db, get_utc_now
from app.models.clinic import ClinicAdmin
from app.models.appointment import Appointment, AppointmentStatusHistory, AppointmentEvent
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.service import Service
from app.schemas.appointment import AppointmentOut, CancelRequest, RescheduleRequest
from app.auth.deps import get_current_clinic_admin

router = APIRouter(prefix="/clinic/appointments", tags=["Appointment Management"])

@router.get("", response_model=List[AppointmentOut])
def list_appointments(
    status: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    service_id: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Appointment).filter(Appointment.clinic_id == admin.clinic_id)

    if status:
        query = query.filter(Appointment.status == status.upper())
    if doctor_id:
        query = query.filter(Appointment.doctor_id == doctor_id)
    if service_id:
        query = query.filter(Appointment.service_id == service_id)
    if from_date:
        dt = datetime.fromisoformat(from_date)
        query = query.filter(Appointment.start_time >= dt)
    if to_date:
        dt = datetime.fromisoformat(to_date)
        query = query.filter(Appointment.start_time <= dt)

    appointments = query.order_by(Appointment.start_time.desc()).all()
    res = []
    for a in appointments:
        patient = db.query(Patient).filter(Patient.id == a.patient_id).first()
        doctor = db.query(Doctor).filter(Doctor.id == a.doctor_id).first()
        service = db.query(Service).filter(Service.id == a.service_id).first()

        if search:
            q = search.lower()
            p_name = (patient.full_name if patient else "").lower()
            p_phone = (patient.phone if patient else "").lower()
            ref = a.reference_number.lower()
            if q not in p_name and q not in p_phone and q not in ref:
                continue

        item = AppointmentOut(
            id=a.id,
            clinic_id=a.clinic_id,
            reference_number=a.reference_number,
            patient_id=a.patient_id,
            patient_name=patient.full_name if patient else "Unknown",
            patient_phone=patient.phone if patient else "",
            doctor_id=a.doctor_id,
            doctor_name=doctor.full_name if doctor else "Unknown",
            service_id=a.service_id,
            service_name=a.service_name_snapshot,
            start_time=a.start_time,
            end_time=a.end_time,
            status=a.status,
            service_name_snapshot=a.service_name_snapshot,
            service_fee_snapshot=float(a.service_fee_snapshot),
            service_duration_snapshot=a.service_duration_snapshot,
            cancellation_reason=a.cancellation_reason,
            notes=a.notes,
            created_at=a.created_at
        )
        res.append(item)
    return res

@router.get("/{appointment_id}")
def get_appointment(
    appointment_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    appt = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.clinic_id == admin.clinic_id
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found in this clinic")

    patient = db.query(Patient).filter(Patient.id == appt.patient_id).first()
    doctor = db.query(Doctor).filter(Doctor.id == appt.doctor_id).first()
    history = db.query(AppointmentStatusHistory).filter(
        AppointmentStatusHistory.appointment_id == appt.id
    ).order_by(AppointmentStatusHistory.created_at.asc()).all()

    return {
        "appointment": {
            "id": appt.id,
            "reference_number": appt.reference_number,
            "clinic_id": appt.clinic_id,
            "patient_name": patient.full_name if patient else "Unknown",
            "patient_phone": patient.phone if patient else "",
            "patient_email": patient.email if patient else "",
            "doctor_name": doctor.full_name if doctor else "Unknown",
            "doctor_specialization": doctor.specialization if doctor else "",
            "service_name": appt.service_name_snapshot,
            "fee": float(appt.service_fee_snapshot),
            "duration_minutes": appt.service_duration_snapshot,
            "start_time": appt.start_time.isoformat(),
            "end_time": appt.end_time.isoformat(),
            "status": appt.status,
            "cancellation_reason": appt.cancellation_reason,
            "notes": appt.notes,
            "created_at": appt.created_at.isoformat()
        },
        "status_history": [{
            "old_status": h.old_status,
            "new_status": h.new_status,
            "changed_by": h.changed_by,
            "reason": h.reason,
            "timestamp": h.created_at.isoformat()
        } for h in history]
    }

@router.post("/{appointment_id}/cancel")
def cancel_appointment(
    appointment_id: str,
    req: CancelRequest,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    """
    CRITICAL: Appointment status state machine.
    Controlled transition to CANCELLED.
    """
    appt = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.clinic_id == admin.clinic_id
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if appt.status in ["CANCELLED", "COMPLETED", "NO_SHOW"]:
        raise HTTPException(status_code=400, detail=f"Cannot cancel appointment with status {appt.status}")

    old_status = appt.status
    appt.status = "CANCELLED"
    appt.cancellation_reason = req.reason.strip()

    history = AppointmentStatusHistory(
        appointment_id=appt.id,
        old_status=old_status,
        new_status="CANCELLED",
        changed_by=f"ADMIN:{admin.full_name}",
        reason=req.reason.strip()
    )
    db.add(history)
    db.commit()

    return {"message": "Appointment cancelled successfully", "id": appt.id, "status": "CANCELLED"}

@router.post("/{appointment_id}/status")
def change_appointment_status(
    appointment_id: str,
    new_status: str = Query(...),
    reason: Optional[str] = Query(None),
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    valid_statuses = ["CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"]
    if new_status.upper() not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid target status. Must be one of {valid_statuses}")

    appt = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.clinic_id == admin.clinic_id
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    old_status = appt.status
    appt.status = new_status.upper()
    if new_status.upper() == "CANCELLED" and reason:
        appt.cancellation_reason = reason

    history = AppointmentStatusHistory(
        appointment_id=appt.id,
        old_status=old_status,
        new_status=new_status.upper(),
        changed_by=f"ADMIN:{admin.full_name}",
        reason=reason
    )
    db.add(history)
    db.commit()
    return {"message": f"Appointment status updated to {new_status.upper()}", "id": appt.id}
