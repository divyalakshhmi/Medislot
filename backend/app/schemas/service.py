from typing import Optional
from pydantic import BaseModel, Field

class ServiceCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: Optional[str] = None
    fee: float = Field(0.00, ge=0.0)
    duration_minutes: int = Field(30, ge=5, le=480)
    is_active: bool = True

class ServiceUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    fee: Optional[float] = Field(None, ge=0.0)
    duration_minutes: Optional[int] = Field(None, ge=5, le=480)
    is_active: Optional[bool] = None

class ServiceOut(BaseModel):
    id: str
    clinic_id: str
    name: str
    description: Optional[str] = None
    fee: float
    duration_minutes: int
    is_active: bool

    model_config = {"from_attributes": True}
