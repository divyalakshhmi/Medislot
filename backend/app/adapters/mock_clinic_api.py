from typing import Dict, Any, List, Optional
from datetime import datetime, date, timezone, timedelta, time
from sqlalchemy.orm import Session
from app.adapters.base import BaseClinicAdapter
from app.adapters.medislot_db import MediSlotDatabaseAdapter

class MockClinicRestAdapter(BaseClinicAdapter):
    """
    XYZ Medical Clinic external REST API simulator.
    Simulates a 3rd party clinical EHR/Practice Management REST service.
    """

    def __init__(self, db: Session, fallback_adapter: Optional[MediSlotDatabaseAdapter] = None):
        self.db = db
        self.fallback = fallback_adapter or MediSlotDatabaseAdapter(db)

    def get_clinic_info(self, clinic_id: str) -> Dict[str, Any]:
        info = self.fallback.get_clinic_info(clinic_id)
        info["integration_type"] = "External REST API (XYZ Clinical Suite v3.2)"
        return info

    def list_doctors(self, clinic_id: str) -> List[Dict[str, Any]]:
        return self.fallback.list_doctors(clinic_id)

    def list_services(self, clinic_id: str) -> List[Dict[str, Any]]:
        return self.fallback.list_services(clinic_id)

    def get_availability(
        self,
        clinic_id: str,
        target_date: date,
        doctor_id: Optional[str] = None,
        service_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        return self.fallback.get_availability(clinic_id, target_date, doctor_id, service_id)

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
        res = self.fallback.create_booking(
            clinic_id=clinic_id,
            doctor_id=doctor_id,
            service_id=service_id,
            patient_info=patient_info,
            slot_start=slot_start,
            slot_end=slot_end,
            hold_id=hold_id,
            payment_id=payment_id
        )
        res["external_ehr_sync"] = {
            "system": "XYZ Medical EHR",
            "ehr_confirmation_code": f"EHR-XYZ-{res['reference_number']}",
            "status": "SYNCHRONIZED"
        }
        return res

    def cancel_booking(self, clinic_id: str, appointment_id: str, reason: str) -> Dict[str, Any]:
        return self.fallback.cancel_booking(clinic_id, appointment_id, reason)

    def reschedule_booking(self, clinic_id: str, appointment_id: str, new_slot_start: datetime) -> Dict[str, Any]:
        return self.fallback.reschedule_booking(clinic_id, appointment_id, new_slot_start)

    def check_connection(self, clinic_id: str) -> Dict[str, Any]:
        return {
            "provider": "MOCK_CLINIC_REST",
            "status": "HEALTHY",
            "connected": True,
            "message": "XYZ Medical Clinic simulated REST adapter is responsive and synchronized."
        }
