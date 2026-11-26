from typing import List, Dict, Any, Optional
from datetime import time, date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.clinic import ClinicAdmin
from app.models.doctor import (
    Doctor,
    DoctorSchedule,
    ScheduleBreak,
    ClinicHoliday,
    DoctorTimeOff
)
from app.auth.deps import get_current_clinic_admin
from pydantic import BaseModel, Field

router = APIRouter(prefix="/clinic/schedules", tags=["Schedule Management"])

class HolidayCreate(BaseModel):
    holiday_date: date
    name: str = Field(..., min_length=2, max_length=255)

class TimeOffCreate(BaseModel):
    doctor_id: str
    start_date: date
    end_date: date
    reason: str = "Leave"

class ScheduleUpdateItem(BaseModel):
    doctor_id: str
    day_of_week: int
    start_time: str
    end_time: str
    is_active: bool = True
    breaks: List[Dict[str, str]] = []

@router.get("")
def get_clinic_schedules(
    doctor_id: Optional[str] = None,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    query = db.query(DoctorSchedule).filter(DoctorSchedule.clinic_id == admin.clinic_id)
    if doctor_id:
        query = query.filter(DoctorSchedule.doctor_id == doctor_id)
    
    schedules = query.all()
    schedules_data = []
    for s in schedules:
        breaks_data = [{"id": b.id, "start_time": b.start_time.strftime("%H:%M"), "end_time": b.end_time.strftime("%H:%M"), "description": b.description} for b in s.breaks]
        schedules_data.append({
            "id": s.id,
            "doctor_id": s.doctor_id,
            "day_of_week": s.day_of_week,
            "start_time": s.start_time.strftime("%H:%M"),
            "end_time": s.end_time.strftime("%H:%M"),
            "is_active": s.is_active,
            "breaks": breaks_data
        })

    holidays = db.query(ClinicHoliday).filter(ClinicHoliday.clinic_id == admin.clinic_id).order_by(ClinicHoliday.holiday_date).all()
    holidays_data = [{"id": h.id, "holiday_date": h.holiday_date.isoformat(), "name": h.name} for h in holidays]

    time_off = db.query(DoctorTimeOff).filter(DoctorTimeOff.clinic_id == admin.clinic_id).order_by(DoctorTimeOff.start_date).all()
    time_off_data = [{"id": t.id, "doctor_id": t.doctor_id, "start_date": t.start_date.isoformat(), "end_date": t.end_date.isoformat(), "reason": t.reason} for t in time_off]

    return {
        "schedules": schedules_data,
        "holidays": holidays_data,
        "time_off": time_off_data
    }

@router.post("")
def save_doctor_schedules(
    items: List[ScheduleUpdateItem],
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    for item in items:
        # Check doctor belongs to clinic
        doc = db.query(Doctor).filter(Doctor.id == item.doctor_id, Doctor.clinic_id == admin.clinic_id).first()
        if not doc:
            continue

        st = time.fromisoformat(item.start_time)
        et = time.fromisoformat(item.end_time)
        if st >= et:
            raise HTTPException(status_code=400, detail="Start time must be before end time")

        # Find or create schedule for this day
        sched = db.query(DoctorSchedule).filter(
            DoctorSchedule.clinic_id == admin.clinic_id,
            DoctorSchedule.doctor_id == item.doctor_id,
            DoctorSchedule.day_of_week == item.day_of_week
        ).first()

        if not sched:
            sched = DoctorSchedule(
                clinic_id=admin.clinic_id,
                doctor_id=item.doctor_id,
                day_of_week=item.day_of_week,
                start_time=st,
                end_time=et,
                is_active=item.is_active
            )
            db.add(sched)
            db.flush()
        else:
            sched.start_time = st
            sched.end_time = et
            sched.is_active = item.is_active
            # Remove old breaks
            db.query(ScheduleBreak).filter(ScheduleBreak.schedule_id == sched.id).delete()

        # Add breaks
        for b in item.breaks:
            bst = time.fromisoformat(b["start_time"])
            bet = time.fromisoformat(b["end_time"])
            if bst < st or bet > et:
                raise HTTPException(status_code=400, detail="Breaks must be within schedule working hours")
            db.add(ScheduleBreak(
                schedule_id=sched.id,
                start_time=bst,
                end_time=bet,
                description=b.get("description", "Break")
            ))

    db.commit()
    return {"message": "Schedules updated successfully"}

@router.post("/holidays", status_code=status.HTTP_201_CREATED)
def add_holiday(
    req: HolidayCreate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    holiday = ClinicHoliday(
        clinic_id=admin.clinic_id,
        holiday_date=req.holiday_date,
        name=req.name.strip()
    )
    db.add(holiday)
    db.commit()
    return {"id": holiday.id, "holiday_date": holiday.holiday_date.isoformat(), "name": holiday.name}

@router.delete("/holidays/{holiday_id}")
def delete_holiday(
    holiday_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    db.query(ClinicHoliday).filter(
        ClinicHoliday.id == holiday_id,
        ClinicHoliday.clinic_id == admin.clinic_id
    ).delete()
    db.commit()
    return {"message": "Holiday deleted"}

@router.post("/time-off", status_code=status.HTTP_201_CREATED)
def add_time_off(
    req: TimeOffCreate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    doc = db.query(Doctor).filter(Doctor.id == req.doctor_id, Doctor.clinic_id == admin.clinic_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found")

    time_off = DoctorTimeOff(
        clinic_id=admin.clinic_id,
        doctor_id=req.doctor_id,
        start_date=req.start_date,
        end_date=req.end_date,
        reason=req.reason.strip()
    )
    db.add(time_off)
    db.commit()
    return {"id": time_off.id, "doctor_id": time_off.doctor_id, "start_date": time_off.start_date.isoformat(), "end_date": time_off.end_date.isoformat()}

@router.delete("/time-off/{time_off_id}")
def delete_time_off(
    time_off_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    db.query(DoctorTimeOff).filter(
        DoctorTimeOff.id == time_off_id,
        DoctorTimeOff.clinic_id == admin.clinic_id
    ).delete()
    db.commit()
    return {"message": "Time-off entry removed"}
