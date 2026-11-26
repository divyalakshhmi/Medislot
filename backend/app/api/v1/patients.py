from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.models.clinic import ClinicAdmin
from app.models.patient import Patient
from app.models.appointment import Appointment
from app.schemas.patient import PatientOut
from app.auth.deps import get_current_clinic_admin

router = APIRouter(prefix="/clinic/patients", tags=["Patient Management"])

@router.get("", response_model=List[PatientOut])
def list_patients(
    search: Optional[str] = Query(None),
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    """
    CRITICAL: Clinic-scoped patient records.
    Never expose one clinic's patients to another clinic.
    """
    query = db.query(Patient).filter(Patient.clinic_id == admin.clinic_id)
    if search:
        search_fmt = f"%{search.strip().lower()}%"
        query = query.filter(
            (func.lower(Patient.full_name).like(search_fmt)) |
            (Patient.phone.like(search_fmt)) |
            (func.lower(Patient.email).like(search_fmt))
        )

    patients = query.order_by(Patient.created_at.desc()).all()
    res = []
    for p in patients:
        total_appts = db.query(Appointment).filter(
            Appointment.patient_id == p.id,
            Appointment.clinic_id == admin.clinic_id
        ).count()
        item = PatientOut.model_validate(p)
        item.total_appointments = total_appts
        res.append(item)
    return res

@router.get("/{patient_id}")
def get_patient_details(
    patient_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    patient = db.query(Patient).filter(
        Patient.id == patient_id,
        Patient.clinic_id == admin.clinic_id
    ).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found in this clinic")

    appointments = db.query(Appointment).filter(
        Appointment.patient_id == patient_id,
        Appointment.clinic_id == admin.clinic_id
    ).order_by(Appointment.start_time.desc()).all()

    appt_history = [{
        "id": a.id,
        "reference_number": a.reference_number,
        "service_name": a.service_name_snapshot,
        "fee": float(a.service_fee_snapshot),
        "start_time": a.start_time.isoformat(),
        "status": a.status
    } for a in appointments]

    return {
        "patient": PatientOut.model_validate(patient),
        "appointments": appt_history
    }
