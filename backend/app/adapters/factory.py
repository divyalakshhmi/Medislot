from sqlalchemy.orm import Session
from app.adapters.base import BaseClinicAdapter
from app.adapters.medislot_db import MediSlotDatabaseAdapter
from app.adapters.google_calendar import GoogleCalendarAdapter
from app.adapters.mock_clinic_api import MockClinicRestAdapter
from app.models.clinic import ClinicIntegration

def get_adapter_for_clinic(clinic_id: str, db: Session) -> BaseClinicAdapter:
    """
    Adapter selection (Part 9.4):
    Resolves the scheduling adapter configured for the clinic.
    Defaults to MediSlotDatabaseAdapter.
    """
    integration = db.query(ClinicIntegration).filter(
        ClinicIntegration.clinic_id == clinic_id
    ).first()

    provider = integration.provider.upper() if integration else "MEDISLOT"

    if provider == "GOOGLE_CALENDAR":
        return GoogleCalendarAdapter(db)
    elif provider == "MOCK_CLINIC_REST":
        return MockClinicRestAdapter(db)
    else:
        return MediSlotDatabaseAdapter(db)
