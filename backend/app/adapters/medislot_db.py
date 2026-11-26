from typing import Dict, Any, List, Optional
from datetime import datetime, date, timezone, timedelta, time
from sqlalchemy.orm import Session
from app.adapters.base import BaseClinicAdapter
from app.models.clinic import Clinic, ClinicSettings
from app.models.doctor import Doctor, DoctorService, DoctorSchedule, ScheduleBreak, ClinicHoliday, DoctorTimeOff
from app.models.service import Service
from app.models.appointment import Appointment, SlotHold, AppointmentStatusHistory
from app.models.patient import Patient
from app.core.database import get_utc_now
import secrets

class MediSlotDatabaseAdapter(BaseClinicAdapter):
    """
    Native MediSlot PostgreSQL transactional scheduling adapter.
    Default for newly registered clinics.
    """

    def __init__(self, db: Session):
        self.db = db

    def get_clinic_info(self, clinic_id: str) -> Dict[str, Any]:
        clinic = self.db.query(Clinic).filter(Clinic.id == clinic_id).first()
        if not clinic:
            raise ValueError(f"Clinic {clinic_id} not found")
        return {
            "id": clinic.id,
            "name": clinic.name,
            "slug": clinic.slug,
            "clinic_type": clinic.clinic_type,
            "phone": clinic.phone,
            "email": clinic.email,
            "address": f"{clinic.address}, {clinic.city}, {clinic.state}, {clinic.country}".strip(", "),
            "timezone": clinic.timezone,
            "website": clinic.website
        }

    def list_doctors(self, clinic_id: str) -> List[Dict[str, Any]]:
        docs = self.db.query(Doctor).filter(Doctor.clinic_id == clinic_id, Doctor.is_active == True).all()
        res = []
        for d in docs:
            svc_ids = [s.service_id for s in d.services]
            res.append({
                "id": d.id,
                "name": d.full_name,
                "specialization": d.specialization,
                "qualification": d.qualification,
                "experience_years": d.experience_years,
                "biography": d.biography,
                "service_ids": svc_ids
            })
        return res

    def list_services(self, clinic_id: str) -> List[Dict[str, Any]]:
        svcs = self.db.query(Service).filter(Service.clinic_id == clinic_id, Service.is_active == True).all()
        return [{
            "id": s.id,
            "name": s.name,
            "description": s.description,
            "fee": float(s.fee),
            "duration_minutes": s.duration_minutes
        } for s in svcs]

    def get_availability(
        self,
        clinic_id: str,
        target_date: date,
        doctor_id: Optional[str] = None,
        service_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        from app.booking.engine import calculate_availability
        return calculate_availability(
            db=self.db,
            clinic_id=clinic_id,
            target_date=target_date,
            doctor_id=doctor_id,
            service_id=service_id
        )

    def create_booking(
        self,
        clinic_id: str,
        doctor_id: str,
        service_id: str,
        patient_info: Dict[str, Any],
        slot_start: datetime,
        slot_end: datetime,
        hold_id: Optional[str] = None,
        payment_id: Optional[str] = None
    ) -> Dict[str, Any]:
        from app.booking.workflow import confirm_appointment_booking
        return confirm_appointment_booking(
            db=self.db,
            clinic_id=clinic_id,
            doctor_id=doctor_id,
            service_id=service_id,
            patient_info=patient_info,
            slot_start=slot_start,
            slot_end=slot_end,
            hold_id=hold_id,
            payment_id=payment_id
        )

    def cancel_booking(self, clinic_id: str, appointment_id: str, reason: str) -> Dict[str, Any]:
        appt = self.db.query(Appointment).filter(
            Appointment.id == appointment_id,
            Appointment.clinic_id == clinic_id
        ).first()
        if not appt:
            raise ValueError("Appointment not found")

        old_status = appt.status
        appt.status = "CANCELLED"
        appt.cancellation_reason = reason

        hist = AppointmentStatusHistory(
            appointment_id=appt.id,
            old_status=old_status,
            new_status="CANCELLED",
            changed_by="PATIENT/ASSISTANT",
            reason=reason
        )
        self.db.add(hist)
        self.db.commit()
        return {"id": appt.id, "status": "CANCELLED", "reference_number": appt.reference_number}

    def reschedule_booking(self, clinic_id: str, appointment_id: str, new_slot_start: datetime) -> Dict[str, Any]:
        appt = self.db.query(Appointment).filter(
            Appointment.id == appointment_id,
            Appointment.clinic_id == clinic_id
        ).first()
        if not appt:
            raise ValueError("Appointment not found")

        duration = timedelta(minutes=appt.service_duration_snapshot)
        new_slot_end = new_slot_start + duration

        old_time = appt.start_time
        appt.start_time = new_slot_start
        appt.end_time = new_slot_end

        hist = AppointmentStatusHistory(
            appointment_id=appt.id,
            old_status=appt.status,
            new_status=appt.status,
            changed_by="PATIENT/ASSISTANT",
            reason=f"Rescheduled from {old_time.isoformat()} to {new_slot_start.isoformat()}"
        )
        self.db.add(hist)
        self.db.commit()
        return {
            "id": appt.id,
            "reference_number": appt.reference_number,
            "new_start_time": new_slot_start.isoformat(),
            "new_end_time": new_slot_end.isoformat()
        }

    def check_connection(self, clinic_id: str) -> Dict[str, Any]:
        return {
            "provider": "MEDISLOT",
            "status": "HEALTHY",
            "connected": True,
            "message": "MediSlot database engine is connected and ready."
        }
