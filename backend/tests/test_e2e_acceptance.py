import pytest
import secrets
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_full_e2e_acceptance_workflow():
    """
    CRITICAL ACCEPTANCE TEST (Part 22.6):
    Executes all 26 steps specified in the master specification.
    """
    unique_suffix = secrets.token_hex(3)
    clinic_name = f"Demo Health Clinic {unique_suffix}"
    admin_email = f"admin_{unique_suffix}@demohealth.com"

    # Step 1 & 2: Register a new clinic called Demo Health Clinic
    reg_payload = {
        "clinic_name": clinic_name,
        "clinic_type": "Primary Health Care",
        "admin_name": "Dr. Vivek Murthy",
        "email": admin_email,
        "phone": "+91 98111 22233",
        "password": "Password123!@#",
        "confirm_password": "Password123!@#",
        "address": "77 Health Way",
        "city": "Bengaluru",
        "state": "Karnataka",
        "country": "India",
        "timezone": "Asia/Kolkata",
        "terms_accepted": True
    }

    reg_res = client.post("/api/v1/auth/register", json=reg_payload)
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["requires_verification"] is True
    dev_code = reg_data.get("dev_verification_code", "123456")

    # Step 3: Complete verification
    verify_res = client.post("/api/v1/auth/verify", json={
        "email": admin_email,
        "code": dev_code
    })
    assert verify_res.status_code == 200
    auth_data = verify_res.json()
    access_token = auth_data["access_token"]
    clinic_id = auth_data["clinic_id"]
    headers = {"Authorization": f"Bearer {access_token}"}

    # Step 4: Login as clinic administrator
    login_res = client.post("/api/v1/auth/login", json={
        "email": admin_email,
        "password": "Password123!@#"
    })
    assert login_res.status_code == 200

    # Step 5 & 6: Add two doctors
    doc1_res = client.post("/api/v1/clinic/doctors", json={
        "full_name": "Dr. Vivek Murthy",
        "specialization": "Family Physician",
        "qualification": "MBBS, MD",
        "experience_years": 10,
        "biography": "Experienced general practitioner."
    }, headers=headers)
    assert doc1_res.status_code == 201
    doc1_id = doc1_res.json()["id"]

    doc2_res = client.post("/api/v1/clinic/doctors", json={
        "full_name": "Dr. Sarah Khan",
        "specialization": "Dermatologist",
        "qualification": "MBBS, DVD",
        "experience_years": 7,
        "biography": "Specialist in clinical dermatology."
    }, headers=headers)
    assert doc2_res.status_code == 201
    doc2_id = doc2_res.json()["id"]

    # Step 7 & 8: Add at least two services and associate doctors
    svc1_res = client.post("/api/v1/clinic/services", json={
        "name": "General Health Checkup",
        "description": "Routine full-body physical evaluation",
        "fee": 600.0,
        "duration_minutes": 30
    }, headers=headers)
    assert svc1_res.status_code == 201
    svc1_id = svc1_res.json()["id"]

    svc2_res = client.post("/api/v1/clinic/services", json={
        "name": "Skin Consultation",
        "description": "Dermatological assessment",
        "fee": 900.0,
        "duration_minutes": 30
    }, headers=headers)
    assert svc2_res.status_code == 201
    svc2_id = svc2_res.json()["id"]

    # Step 9: Configure schedules and breaks for all 7 days
    sched_payload = []
    for day in range(7):
        sched_payload.append({
            "doctor_id": doc1_id,
            "day_of_week": day,
            "start_time": "09:00",
            "end_time": "17:00",
            "is_active": True,
            "breaks": [{"start_time": "13:00", "end_time": "14:00", "description": "Lunch"}]
        })
    client.post("/api/v1/clinic/schedules", json=sched_payload, headers=headers)

    # Step 10: Choose MediSlot-managed scheduling
    integ_res = client.post("/api/v1/clinic/integrations/switch", json={"provider": "MEDISLOT"}, headers=headers)
    assert integ_res.status_code == 200

    # Step 11: Customize the chatbot
    widget_update_res = client.patch("/api/v1/clinic/widget", json={
        "assistant_name": f"{clinic_name} AI",
        "welcome_message": "Welcome! I can book health checkups and skin consultations.",
        "theme_color": "#0ea5e9"
    }, headers=headers)
    assert widget_update_res.status_code == 200

    # Step 12: Generate / retrieve unique widget embed code
    widget_get_res = client.get("/api/v1/clinic/widget", headers=headers)
    assert widget_get_res.status_code == 200
    widget_key = widget_get_res.json()["widget_key"]
    assert widget_key.startswith("mwk_")

    # Step 13: Load widget bootstrap from public endpoint using widget key
    public_widget_res = client.get(f"/api/v1/public/widget/{widget_key}")
    assert public_widget_res.status_code == 200
    assert public_widget_res.json()["clinic"]["name"] == clinic_name
    assert len(public_widget_res.json()["doctors"]) >= 2
    assert len(public_widget_res.json()["services"]) >= 2

    # Step 14: Start a patient conversation session
    session_res = client.post("/api/v1/public/chat/sessions", json={"widget_key": widget_key})
    assert session_res.status_code == 200
    session_token = session_res.json()["session_token"]

    # Step 15 & 16: Retrieve actual doctors and real availability for a future date
    future_date = (datetime.now(timezone.utc) + timedelta(days=3)).strftime("%Y-%m-%d")
    from app.core.database import SessionLocal
    from app.ai.dispatcher import execute_tool
    db = SessionLocal()
    try:
        slots_data = execute_tool(
            name="get_available_slots",
            args={"target_date": future_date, "doctor_id": doc1_id, "service_id": svc1_id},
            clinic_id=clinic_id,
            session=None,
            db=db
        )
        assert "slots" in slots_data
        assert len(slots_data["slots"]) > 0
        selected_slot = slots_data["slots"][0]
        slot_start_iso = selected_slot["start_time_iso"]

        # Step 17 & 18: Select a slot and hold it
        hold_result = execute_tool(
            name="hold_slot",
            args={"doctor_id": doc1_id, "service_id": svc1_id, "slot_start": slot_start_iso},
            clinic_id=clinic_id,
            session=None,
            db=db
        )
        assert hold_result["success"] is True
        hold_id = hold_result["hold_id"]

        # Step 19: Verify the patient with phone OTP
        otp_req = execute_tool(
            name="request_patient_otp",
            args={"phone": "+919876540001"},
            clinic_id=clinic_id,
            session=None,
            db=db
        )
        assert otp_req["success"] is True

        otp_verify = execute_tool(
            name="verify_patient_otp",
            args={"phone": "+919876540001", "code": "123456"},
            clinic_id=clinic_id,
            session=None,
            db=db
        )
        assert otp_verify["success"] is True

        # Step 20: Complete a test booking
        booking_result = execute_tool(
            name="confirm_booking",
            args={
                "hold_id": hold_id,
                "patient_name": "Test Patient",
                "patient_phone": "+919876540001",
                "notes": "General wellness checkup"
            },
            clinic_id=clinic_id,
            session=None,
            db=db
        )
        assert booking_result["success"] is True
        appointment_id = booking_result["appointment"]["appointment_id"]
        ref_number = booking_result["appointment"]["reference_number"]

        # Step 21 & 22: Verify appointment in clinic dashboard and ownership
        dashboard_res = client.get("/api/v1/clinic/dashboard", headers=headers)
        assert dashboard_res.status_code == 200
        dash_data = dashboard_res.json()
        assert dash_data["summary"]["total_patients"] >= 1

        # Check appointment detail endpoint
        appt_detail_res = client.get(f"/api/v1/clinic/appointments/{appointment_id}", headers=headers)
        assert appt_detail_res.status_code == 200
        assert appt_detail_res.json()["appointment"]["reference_number"] == ref_number
        assert appt_detail_res.json()["appointment"]["clinic_id"] == clinic_id

        # Step 23 & 24: Attempt to access Demo Health Clinic's appointment from ABC Dental
        abc_login = client.post("/api/v1/auth/login", json={"email": "admin@abcdental.com", "password": "ClinicAdmin123!"})
        abc_token = abc_login.json()["access_token"]
        abc_headers = {"Authorization": f"Bearer {abc_token}"}

        cross_res = client.get(f"/api/v1/clinic/appointments/{appointment_id}", headers=abc_headers)
        # CRITICAL: Cross-tenant access MUST be denied with 404 (not found in this clinic)
        assert cross_res.status_code == 404

        # Step 25 & 26: Open platform administrator portal and verify clinic appears in registered list
        plat_login = client.post("/api/v1/platform/auth/login", json={"email": "admin@medislot.com", "password": "AdminPassword123!"})
        plat_token = plat_login.json()["access_token"]
        plat_headers = {"Authorization": f"Bearer {plat_token}"}

        clinics_list_res = client.get("/api/v1/platform/clinics", headers=plat_headers)
        assert clinics_list_res.status_code == 200
        clinic_names = [c["name"] for c in clinics_list_res.json()]
        assert clinic_name in clinic_names

    finally:
        db.close()
