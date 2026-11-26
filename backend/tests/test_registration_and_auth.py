import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    assert res.json()["database"] == "connected"

def test_clinic_registration_and_duplicate_prevention():
    # 1. Register new clinic
    clinic_payload = {
        "clinic_name": "Sunrise Wellness Clinic",
        "clinic_type": "Multi-Specialty",
        "admin_name": "Dr. Sunita Rao",
        "email": "sunita@sunrisewellness.com",
        "phone": "+91 9988776655",
        "password": "SecurePassword123!",
        "confirm_password": "SecurePassword123!",
        "address": "12 Ring Road",
        "city": "Bengaluru",
        "state": "Karnataka",
        "country": "India",
        "timezone": "Asia/Kolkata",
        "terms_accepted": True
    }

    res = client.post("/api/v1/auth/register", json=clinic_payload)
    assert res.status_code in [201, 409] # 201 on first run, 409 if already registered

    # 2. Attempt duplicate registration with same email
    dup_res = client.post("/api/v1/auth/register", json=clinic_payload)
    assert dup_res.status_code == 409
    assert "already exists" in dup_res.json()["detail"]

def test_demo_clinic_logins():
    # ABC Dental Clinic Login
    abc_res = client.post("/api/v1/auth/login", json={
        "email": "admin@abcdental.com",
        "password": "ClinicAdmin123!"
    })
    assert abc_res.status_code == 200
    abc_data = abc_res.json()
    assert "access_token" in abc_data
    assert abc_data["clinic_slug"] == "abc-dental"

    # XYZ Medical Clinic Login
    xyz_res = client.post("/api/v1/auth/login", json={
        "email": "admin@xyzmedical.com",
        "password": "ClinicAdmin123!"
    })
    assert xyz_res.status_code == 200
    xyz_data = xyz_res.json()
    assert "access_token" in xyz_data
    assert xyz_data["clinic_slug"] == "xyz-medical"

def test_platform_admin_login():
    res = client.post("/api/v1/platform/auth/login", json={
        "email": "admin@medislot.com",
        "password": "AdminPassword123!"
    })
    assert res.status_code == 200
    assert "access_token" in res.json()
