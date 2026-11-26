from typing import Dict, Any, List, Optional
from datetime import datetime, date, timezone, timedelta
import urllib.parse
import urllib.request
import json
import logging
from sqlalchemy.orm import Session
from app.adapters.base import BaseClinicAdapter
from app.adapters.medislot_db import MediSlotDatabaseAdapter
from app.models.clinic import Clinic, ClinicIntegration
from app.core.config import settings
from app.core.database import get_utc_now

logger = logging.getLogger(__name__)

def generate_google_calendar_web_link(
    summary: str,
    description: str,
    start_dt: datetime,
    end_dt: datetime,
    location: str = ""
) -> str:
    """
    Generates universal 1-click Google Calendar web event URL for instant addition by patient/doctor.
    """
    # Google Calendar expects dates formatted as YYYYMMDDTHHMMSSZ in UTC
    s_utc = start_dt.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    e_utc = end_dt.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    params = {
        "action": "TEMPLATE",
        "text": summary,
        "details": description,
        "location": location,
        "dates": f"{s_utc}/{e_utc}"
    }
    return f"https://calendar.google.com/calendar/render?{urllib.parse.urlencode(params)}"

def refresh_google_access_token(
    refresh_token: str,
    client_id: str,
    client_secret: str
) -> Optional[Dict[str, Any]]:
    """
    Refreshes an expired Google OAuth access token using the stored refresh_token.
    """
    url = "https://oauth2.googleapis.com/token"
    payload = {
        "client_id": client_id,
        "client_secret": client_secret,
        "refresh_token": refresh_token,
        "grant_type": "refresh_token"
    }
    try:
        req = urllib.request.Request(
            url,
            data=urllib.parse.urlencode(payload).encode("utf-8"),
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data
    except Exception as e:
        logger.error(f"Google access token refresh failed: {e}")
        return None

def push_event_to_google_calendar(
    access_token: str,
    summary: str,
    description: str,
    start_dt: datetime,
    end_dt: datetime,
    timezone_str: str = "Asia/Kolkata"
) -> Dict[str, Any]:
    """
    Calls Google Calendar API v3 to insert an event into the primary calendar.
    """
    url = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
    body = {
        "summary": summary,
        "description": description,
        "start": {
            "dateTime": start_dt.isoformat(),
            "timeZone": timezone_str
        },
        "end": {
            "dateTime": end_dt.isoformat(),
            "timeZone": timezone_str
        },
        "reminders": {
            "useDefault": False,
            "overrides": [
                {"method": "popup", "minutes": 30},
                {"method": "email", "minutes": 60}
            ]
        }
    }
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(body).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json"
            },
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            event_data = json.loads(resp.read().decode("utf-8"))
            return {
                "synced": True,
                "event_id": event_data.get("id"),
                "html_link": event_data.get("htmlLink")
            }
    except Exception as e:
        logger.warning(f"Google Calendar API event creation notice: {e}")
        return {
            "synced": False,
            "error": str(e)
        }

class GoogleCalendarAdapter(BaseClinicAdapter):
    """
    Google Calendar OAuth integration adapter.
    Maps doctors and practice bookings to Google Calendars.
    Crucial Rule (Part 9.2):
    PostgreSQL remains the source of truth for atomic reservations; Google Calendar synchronizes booking events.
    """

    def __init__(self, db: Session, fallback_adapter: Optional[MediSlotDatabaseAdapter] = None):
        self.db = db
        self.fallback_adapter = fallback_adapter or MediSlotDatabaseAdapter(db)

    def is_configured(self) -> bool:
        return bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)

    def get_clinic_info(self, clinic_id: str) -> Dict[str, Any]:
        return self.fallback_adapter.get_clinic_info(clinic_id)

    def list_doctors(self, clinic_id: str) -> List[Dict[str, Any]]:
        return self.fallback_adapter.list_doctors(clinic_id)

    def list_services(self, clinic_id: str) -> List[Dict[str, Any]]:
        return self.fallback_adapter.list_services(clinic_id)

    def get_availability(
        self,
        clinic_id: str,
        target_date: date,
        doctor_id: Optional[str] = None,
        service_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        return self.fallback_adapter.get_availability(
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
        # 1. PostgreSQL transactional creation (atomic reservation guarantee)
        res = self.fallback_adapter.create_booking(
            clinic_id=clinic_id,
            doctor_id=doctor_id,
            service_id=service_id,
            patient_info=patient_info,
            slot_start=slot_start,
            slot_end=slot_end,
            hold_id=hold_id,
            payment_id=payment_id
        )

        clinic = self.db.query(Clinic).filter(Clinic.id == clinic_id).first()
        clinic_name = clinic.name if clinic else "Clinic"
        clinic_tz = clinic.timezone if clinic and clinic.timezone else "Asia/Kolkata"

        summary = f"[MediSlot] {res.get('service_name', 'Consultation')} - {res.get('patient_name', 'Patient')}"
        description = (
            f"MediSlot Appointment Details:\n"
            f"• Patient: {res.get('patient_name', '')}\n"
            f"• Phone: {patient_info.get('phone', '')}\n"
            f"• Doctor: {res.get('doctor_name', '')}\n"
            f"• Service: {res.get('service_name', '')}\n"
            f"• Reference: {res.get('reference_number', '')}\n"
            f"• Status: CONFIRMED\n"
        )
        web_link = generate_google_calendar_web_link(summary, description, slot_start, slot_end, clinic_name)
        res["google_calendar_link"] = web_link

        # 2. Synchronize to Doctor's Google Calendar if OAuth connected
        integ = self.db.query(ClinicIntegration).filter(
            ClinicIntegration.clinic_id == clinic_id,
            ClinicIntegration.provider == "GOOGLE_CALENDAR"
        ).first()

        if integ and integ.status == "CONNECTED" and integ.config_data:
            cfg = dict(integ.config_data)
            access_token = cfg.get("access_token")
            refresh_token = cfg.get("refresh_token")

            # Check if token is expired or expiring
            expires_at_str = cfg.get("expires_at")
            need_refresh = False
            if expires_at_str:
                try:
                    exp_dt = datetime.fromisoformat(expires_at_str)
                    if get_utc_now() >= exp_dt - timedelta(minutes=5):
                        need_refresh = True
                except Exception:
                    pass

            if need_refresh and refresh_token:
                ref_res = refresh_google_access_token(
                    refresh_token,
                    settings.GOOGLE_CLIENT_ID,
                    settings.GOOGLE_CLIENT_SECRET
                )
                if ref_res and "access_token" in ref_res:
                    access_token = ref_res["access_token"]
                    cfg["access_token"] = access_token
                    expires_in = ref_res.get("expires_in", 3600)
                    cfg["expires_at"] = (get_utc_now() + timedelta(seconds=expires_in)).isoformat()
                    integ.config_data = cfg
                    self.db.commit()

            if access_token:
                api_res = push_event_to_google_calendar(
                    access_token,
                    summary,
                    description,
                    slot_start,
                    slot_end,
                    clinic_tz
                )
                res["google_calendar_event"] = api_res
                if api_res.get("synced"):
                    res["google_calendar_event"]["html_link"] = api_res.get("html_link") or web_link
                    integ.last_synced_at = get_utc_now()
                    self.db.commit()
            else:
                res["google_calendar_event"] = {"synced": False, "html_link": web_link}
        else:
            res["google_calendar_event"] = {"synced": False, "html_link": web_link}

        return res

    def cancel_booking(self, clinic_id: str, appointment_id: str, reason: str) -> Dict[str, Any]:
        return self.fallback_adapter.cancel_booking(clinic_id, appointment_id, reason)

    def reschedule_booking(self, clinic_id: str, appointment_id: str, new_slot_start: datetime) -> Dict[str, Any]:
        return self.fallback_adapter.reschedule_booking(clinic_id, appointment_id, new_slot_start)

    def check_connection(self, clinic_id: str) -> Dict[str, Any]:
        if not self.is_configured():
            return {
                "provider": "GOOGLE_CALENDAR",
                "status": "NOT_CONFIGURED",
                "connected": False,
                "message": "Google Calendar OAuth client ID and secret must be supplied in .env"
            }
        integ = self.db.query(ClinicIntegration).filter(
            ClinicIntegration.clinic_id == clinic_id,
            ClinicIntegration.provider == "GOOGLE_CALENDAR"
        ).first()
        if not integ or integ.status != "CONNECTED":
            return {
                "provider": "GOOGLE_CALENDAR",
                "status": "NOT_CONNECTED",
                "connected": False,
                "message": "Google OAuth authorization required. Click 'Connect with Google Calendar' to link account."
            }
        email = integ.config_data.get("connected_email") if integ.config_data else None
        return {
            "provider": "GOOGLE_CALENDAR",
            "status": "CONNECTED",
            "connected": True,
            "message": f"Google Calendar connection valid for {email or 'authorized Google account'}."
        }
