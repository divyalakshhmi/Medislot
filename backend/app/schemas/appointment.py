from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field

class AppointmentOut(BaseModel):
    id: str
    clinic_id: str
    reference_number: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_phone: Optional[str] = None
    doctor_id: str
    doctor_name: Optional[str] = None
    service_id: str
    service_name: Optional[str] = None
    start_time: datetime
    end_time: datetime
    status: str
    service_name_snapshot: str
    service_fee_snapshot: float
    service_duration_snapshot: int
    cancellation_reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}

class RescheduleRequest(BaseModel):
    new_slot_start: datetime
    reason: Optional[str] = None

class CancelRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)
