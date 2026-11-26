import pytest
import secrets
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_availability_and_concurrent_slot_hold():
    """
    CRITICAL: Concurrency test (Part 10.3 & 22.4)
    Two patients trying to hold the exact same slot.
    Only one must succeed.
    """
    # 1. Get widget bootstrap for ABC Dental
    widget_res = client.get("/api/v1/public/widget/mwk_abcdentaldemo1234567890abcdef")
    assert widget_res.status_code == 200
    data = widget_res.json()
    doctor_id = data["doctors"][0]["id"]
    service_id = data["services"][0]["id"]

    # 2. Pick a unique future slot time
    unique_day = 10 + secrets.randbelow(15)
    target_slot = (datetime.now(timezone.utc) + timedelta(days=unique_day, hours=10)).replace(minute=0, second=0, microsecond=0)
    slot_iso = target_slot.isoformat()

    # 3. Create two distinct chat sessions
    sess1 = client.post("/api/v1/public/chat/sessions", json={"widget_key": "mwk_abcdentaldemo1234567890abcdef"}).json()
    sess2 = client.post("/api/v1/public/chat/sessions", json={"widget_key": "mwk_abcdentaldemo1234567890abcdef"}).json()

    from app.core.database import SessionLocal
    from app.ai.dispatcher import execute_tool
    from app.models.clinic import Clinic
    from app.models.appointment import SlotHold
    db = SessionLocal()
    try:
        clinic = db.query(Clinic).filter(Clinic.slug == "abc-dental").first()

        # Clean any stale hold on this slot from a previous test run
        db.query(SlotHold).filter(
            SlotHold.doctor_id == doctor_id,
            SlotHold.slot_start == target_slot
        ).delete()
        db.commit()

        # Patient 1 holds the slot
        hold1 = execute_tool(
            name="hold_slot",
            args={"doctor_id": doctor_id, "service_id": service_id, "slot_start": slot_iso},
            clinic_id=clinic.id,
            session=None,
            db=db
        )
        assert hold1["success"] is True, f"Hold 1 failed: {hold1}"
        assert "hold_id" in hold1

        # Patient 2 attempts to hold the EXACT SAME slot concurrently
        hold2 = execute_tool(
            name="hold_slot",
            args={"doctor_id": doctor_id, "service_id": service_id, "slot_start": slot_iso},
            clinic_id=clinic.id,
            session=None,
            db=db
        )
        # Must fail!
        assert hold2["success"] is False
        assert "currently being held by another patient" in hold2["error"]

    finally:
        db.close()
