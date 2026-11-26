from typing import List, Optional
from datetime import time
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.clinic import ClinicAdmin
from app.models.doctor import (
    Doctor,
    DoctorService,
    DoctorSchedule,
    ScheduleBreak
)
from app.models.service import Service
from app.models.appointment import Appointment
from app.schemas.doctor import DoctorCreate, DoctorUpdate, DoctorOut
from app.auth.deps import get_current_clinic_admin

router = APIRouter(prefix="/clinic/doctors", tags=["Doctor Management"])

@router.get("", response_model=List[DoctorOut])
def list_doctors(
    active_only: bool = Query(False),
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Doctor).filter(Doctor.clinic_id == admin.clinic_id)
    if active_only:
        query = query.filter(Doctor.is_active == True)

    doctors = query.order_by(Doctor.full_name).all()
    res = []
    for d in doctors:
        service_ids = [s.service_id for s in d.services]
        item = DoctorOut.model_validate(d)
        item.service_ids = service_ids
        res.append(item)
    return res

@router.post("", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
def create_doctor(
    req: DoctorCreate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    doctor = Doctor(
        clinic_id=admin.clinic_id,
        full_name=req.full_name.strip(),
        specialization=req.specialization.strip(),
        qualification=req.qualification.strip(),
        experience_years=req.experience_years,
        biography=req.biography,
        profile_image_url=req.profile_image_url,
        email=req.email,
        phone=req.phone,
        is_active=True
    )
    db.add(doctor)
    db.flush()

    # Link services (ensuring services belong to the authenticated clinic!)
    if req.service_ids:
        clinic_services = db.query(Service.id).filter(
            Service.clinic_id == admin.clinic_id,
            Service.id.in_(req.service_ids)
        ).all()
        valid_service_ids = {s.id for s in clinic_services}

        for s_id in valid_service_ids:
            link = DoctorService(
                clinic_id=admin.clinic_id,
                doctor_id=doctor.id,
                service_id=s_id
            )
            db.add(link)

    # Add schedules if provided (or default Monday-Friday 09:00 - 17:00)
    if req.schedules:
        for sched_req in req.schedules:
            st = time.fromisoformat(sched_req.start_time)
            et = time.fromisoformat(sched_req.end_time)
            sched = DoctorSchedule(
                clinic_id=admin.clinic_id,
                doctor_id=doctor.id,
                day_of_week=sched_req.day_of_week,
                start_time=st,
                end_time=et,
                is_active=sched_req.is_active
            )
            db.add(sched)
            db.flush()
            for b in sched_req.breaks:
                bst = time.fromisoformat(b.start_time)
                bet = time.fromisoformat(b.end_time)
                s_break = ScheduleBreak(
                    schedule_id=sched.id,
                    start_time=bst,
                    end_time=bet,
                    description=b.description
                )
                db.add(s_break)
    else:
        # Default Mon-Fri 09:00 - 17:00 with lunch break 13:00-14:00
        for day in range(5):
            sched = DoctorSchedule(
                clinic_id=admin.clinic_id,
                doctor_id=doctor.id,
                day_of_week=day,
                start_time=time(9, 0),
                end_time=time(17, 0),
                is_active=True
            )
            db.add(sched)
            db.flush()
            db.add(ScheduleBreak(
                schedule_id=sched.id,
                start_time=time(13, 0),
                end_time=time(14, 0),
                description="Lunch Break"
            ))

    db.commit()
    db.refresh(doctor)

    res = DoctorOut.model_validate(doctor)
    res.service_ids = [s.service_id for s in doctor.services]
    return res

@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(
    doctor_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id,
        Doctor.clinic_id == admin.clinic_id
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    res = DoctorOut.model_validate(doctor)
    res.service_ids = [s.service_id for s in doctor.services]
    return res

@router.patch("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: str,
    req: DoctorUpdate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id,
        Doctor.clinic_id == admin.clinic_id
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    update_data = req.model_dump(exclude_unset=True)
    service_ids = update_data.pop("service_ids", None)

    for field, val in update_data.items():
        setattr(doctor, field, val)

    if service_ids is not None:
        db.query(DoctorService).filter(DoctorService.doctor_id == doctor.id).delete()
        clinic_services = db.query(Service.id).filter(
            Service.clinic_id == admin.clinic_id,
            Service.id.in_(service_ids)
        ).all()
        for s in clinic_services:
            db.add(DoctorService(
                clinic_id=admin.clinic_id,
                doctor_id=doctor.id,
                service_id=s.id
            ))

    db.commit()
    db.refresh(doctor)
    res = DoctorOut.model_validate(doctor)
    res.service_ids = [s.service_id for s in doctor.services]
    return res

@router.delete("/{doctor_id}")
def deactivate_doctor(
    doctor_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    """
    CRITICAL: Do not permanently delete doctors who have historical appointments.
    Soft deactivate to maintain historical references safely.
    """
    doctor = db.query(Doctor).filter(
        Doctor.id == doctor_id,
        Doctor.clinic_id == admin.clinic_id
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    doctor.is_active = False
    db.commit()
    return {"message": "Doctor deactivated successfully", "id": doctor_id}
