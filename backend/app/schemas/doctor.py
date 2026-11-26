from typing import Optional, List
from datetime import time, date
from pydantic import BaseModel, Field

class ScheduleBreakSchema(BaseModel):
    start_time: str # "13:00"
    end_time: str   # "14:00"
    description: str = "Break"

class DoctorScheduleSchema(BaseModel):
    day_of_week: int # 0=Monday..6=Sunday
    start_time: str # "09:00"
    end_time: str   # "17:00"
    is_active: bool = True
    breaks: List[ScheduleBreakSchema] = []

class DoctorCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    specialization: str = Field(..., min_length=2, max_length=255)
    qualification: str = Field("", max_length=255)
    experience_years: int = Field(5, ge=0)
    biography: Optional[str] = None
    profile_image_url: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    service_ids: List[str] = []
    schedules: List[DoctorScheduleSchema] = []

class DoctorUpdate(BaseModel):
    full_name: Optional[str] = None
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = None
    biography: Optional[str] = None
    profile_image_url: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None
    service_ids: Optional[List[str]] = None

class DoctorOut(BaseModel):
    id: str
    clinic_id: str
    full_name: str
    specialization: str
    qualification: str
    experience_years: int
    biography: Optional[str] = None
    profile_image_url: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    is_active: bool
    service_ids: List[str] = []

    model_config = {"from_attributes": True}
