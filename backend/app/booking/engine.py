from typing import List, Dict, Any, Optional
from datetime import datetime, date, time, timedelta, timezone
from zoneinfo import ZoneInfo
from sqlalchemy.orm import Session
from app.core.database import get_utc_now
from app.models.clinic import Clinic, ClinicSettings
from app.models.doctor import Doctor, DoctorService, DoctorSchedule, ScheduleBreak, ClinicHoliday, DoctorTimeOff
from app.models.service import Service
from app.models.appointment import Appointment, SlotHold

def calculate_availability(
    db: Session,
    clinic_id: str,
    target_date: date,
    doctor_id: Optional[str] = None,
    service_id: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    DETERMINISTIC AVAILABILITY ENGINE (Part 10.1):
    Considers:
    - Clinic timezone
    - Clinic working hours / lead time / max booking horizon
    - Clinic holidays
    - Doctor active status & specific schedules
    - Doctor breaks
    - Doctor time off
    - Existing appointments (not cancelled)
    - Active slot holds (expires_at > now and status == 'HELD')
    - Service duration
    All calculations deterministic. Never invented.
    """
    clinic = db.query(Clinic).filter(Clinic.id == clinic_id).first()
    if not clinic:
        return []

    try:
        clinic_tz = ZoneInfo(clinic.timezone)
    except Exception:
        clinic_tz = ZoneInfo("Asia/Kolkata")

    settings = db.query(ClinicSettings).filter(ClinicSettings.clinic_id == clinic_id).first()
    lead_time_min = settings.booking_lead_time_minutes if settings else 60
    max_horizon_days = settings.max_booking_horizon_days if settings else 30

    now_utc = get_utc_now()
    now_clinic = now_utc.astimezone(clinic_tz)

    # Validate target date within horizon
    today_clinic = now_clinic.date()
    if target_date < today_clinic:
        return []
    if target_date > today_clinic + timedelta(days=max_horizon_days):
        return []

    # Check clinic holiday
    holiday = db.query(ClinicHoliday).filter(
        ClinicHoliday.clinic_id == clinic_id,
        ClinicHoliday.holiday_date == target_date
    ).first()
    if holiday:
        return []

    # Get services
    if service_id:
        services = db.query(Service).filter(
            Service.id == service_id,
            Service.clinic_id == clinic_id,
            Service.is_active == True
        ).all()
    else:
        services = db.query(Service).filter(
            Service.clinic_id == clinic_id,
            Service.is_active == True
        ).all()

    if not services:
        return []
    service_map = {s.id: s for s in services}

    # Get doctors
    doc_query = db.query(Doctor).filter(Doctor.clinic_id == clinic_id, Doctor.is_active == True)
    if doctor_id:
        doc_query = doc_query.filter(Doctor.id == doctor_id)
    doctors = doc_query.all()
    if not doctors:
        return []

    target_day_of_week = target_date.weekday() # 0=Monday..6=Sunday
    available_slots: List[Dict[str, Any]] = []

    # Clean up expired holds before checking
    db.query(SlotHold).filter(
        SlotHold.clinic_id == clinic_id,
        SlotHold.status == "HELD",
        SlotHold.expires_at <= now_utc
    ).update({"status": "EXPIRED"})
    db.commit()

    for doc in doctors:
        # Check doctor time off
        time_off = db.query(DoctorTimeOff).filter(
            DoctorTimeOff.clinic_id == clinic_id,
            DoctorTimeOff.doctor_id == doc.id,
            DoctorTimeOff.start_date <= target_date,
            DoctorTimeOff.end_date >= target_date
        ).first()
        if time_off:
            continue

        # Get doctor schedule for target_day_of_week
        schedule = db.query(DoctorSchedule).filter(
            DoctorSchedule.clinic_id == clinic_id,
            DoctorSchedule.doctor_id == doc.id,
            DoctorSchedule.day_of_week == target_day_of_week,
            DoctorSchedule.is_active == True
        ).first()
        if not schedule:
            continue

        breaks = db.query(ScheduleBreak).filter(ScheduleBreak.schedule_id == schedule.id).all()

        # Doctor services
        doc_service_links = db.query(DoctorService).filter(
            DoctorService.clinic_id == clinic_id,
            DoctorService.doctor_id == doc.id
        ).all()
        doc_service_ids = {dsl.service_id for dsl in doc_service_links}

        # Filter services available for this doctor
        applicable_services = [s for s in services if not doc_service_ids or s.id in doc_service_ids]
        if not applicable_services:
            applicable_services = services # if no specific link, doctor provides all clinic services

        # If no specific service requested, use the primary consultation service
        # to prevent duplicate timeslots for the same doctor across multiple service variations
        target_services = [applicable_services[0]] if (not service_id and applicable_services) else applicable_services

        for svc in target_services:
            slot_duration = timedelta(minutes=svc.duration_minutes)

            # Generate slots from schedule.start_time to schedule.end_time
            curr_start_dt = datetime.combine(target_date, schedule.start_time, tzinfo=clinic_tz)
            day_end_dt = datetime.combine(target_date, schedule.end_time, tzinfo=clinic_tz)

            while curr_start_dt + slot_duration <= day_end_dt:
                curr_end_dt = curr_start_dt + slot_duration

                # Check if in past or within booking lead time
                if curr_start_dt < (now_clinic + timedelta(minutes=lead_time_min)):
                    curr_start_dt += timedelta(minutes=15) # 15-minute slot increments
                    continue

                # Check breaks
                in_break = False
                for b in breaks:
                    b_start = datetime.combine(target_date, b.start_time, tzinfo=clinic_tz)
                    b_end = datetime.combine(target_date, b.end_time, tzinfo=clinic_tz)
                    if not (curr_end_dt <= b_start or curr_start_dt >= b_end):
                        in_break = True
                        break
                if in_break:
                    curr_start_dt += timedelta(minutes=15)
                    continue

                # Convert to UTC for database comparison
                start_utc = curr_start_dt.astimezone(timezone.utc)
                end_utc = curr_end_dt.astimezone(timezone.utc)

                # Check existing appointments for this doctor overlapping this slot
                existing_appt = db.query(Appointment).filter(
                    Appointment.clinic_id == clinic_id,
                    Appointment.doctor_id == doc.id,
                    Appointment.status.in_(["CONFIRMED", "PENDING_VERIFICATION", "PENDING_PAYMENT", "HOLD"]),
                    Appointment.start_time < end_utc,
                    Appointment.end_time > start_utc
                ).first()

                if existing_appt:
                    curr_start_dt += timedelta(minutes=15)
                    continue

                # Check active slot holds for this doctor overlapping this slot
                existing_hold = db.query(SlotHold).filter(
                    SlotHold.clinic_id == clinic_id,
                    SlotHold.doctor_id == doc.id,
                    SlotHold.status == "HELD",
                    SlotHold.expires_at > now_utc,
                    SlotHold.slot_start < end_utc,
                    SlotHold.slot_end > start_utc
                ).first()

                if existing_hold:
                    curr_start_dt += timedelta(minutes=15)
                    continue

                # Valid available slot!
                available_slots.append({
                    "doctor_id": doc.id,
                    "doctor_name": doc.full_name,
                    "specialization": doc.specialization,
                    "service_id": svc.id,
                    "service_name": svc.name,
                    "service_fee": float(svc.fee),
                    "duration_minutes": svc.duration_minutes,
                    "start_time_iso": start_utc.isoformat(),
                    "end_time_iso": end_utc.isoformat(),
                    "display_time": curr_start_dt.strftime("%I:%M %p"),
                    "display_date": target_date.strftime("%A, %b %d, %Y")
                })

                curr_start_dt += slot_duration

    # Sort all slots chronologically
    available_slots.sort(key=lambda s: s["start_time_iso"])
    return available_slots
