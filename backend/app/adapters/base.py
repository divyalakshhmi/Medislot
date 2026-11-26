from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
from datetime import datetime, date

class BaseClinicAdapter(ABC):
    """
    Common scheduling adapter interface for MediSlot.
    Clinics can use MediSlot-managed DB, Google Calendar, or External REST APIs.
    """

    @abstractmethod
    def get_clinic_info(self, clinic_id: str) -> Dict[str, Any]:
        pass

    @abstractmethod
    def list_doctors(self, clinic_id: str) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def list_services(self, clinic_id: str) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def get_availability(
        self,
        clinic_id: str,
        target_date: date,
        doctor_id: Optional[str] = None,
        service_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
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
        pass

    @abstractmethod
    def cancel_booking(self, clinic_id: str, appointment_id: str, reason: str) -> Dict[str, Any]:
        pass

    @abstractmethod
    def reschedule_booking(self, clinic_id: str, appointment_id: str, new_slot_start: datetime) -> Dict[str, Any]:
        pass

    @abstractmethod
    def check_connection(self, clinic_id: str) -> Dict[str, Any]:
        pass
