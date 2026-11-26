from typing import Optional, List
from datetime import date, datetime
from pydantic import BaseModel, EmailStr

class PatientOut(BaseModel):
    id: str
    clinic_id: str
    full_name: str
    phone: str
    email: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    total_appointments: int = 0

    model_config = {"from_attributes": True}
