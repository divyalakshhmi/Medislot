import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_tenant_isolation_appointments():
    """
    CRITICAL: Tenant isolation test (Part 16 & Part 22.5)
    Clinic A administrator MUST NOT be able to access Clinic B's appointments.
    """
    # 1. Login as ABC Dental Clinic
    abc_login = client.post("/api/v1/auth/login", json={
        "email": "admin@abcdental.com",
        "password": "ClinicAdmin123!"
    })
    assert abc_login.status_code == 200
    abc_token = abc_login.json()["access_token"]
    abc_headers = {"Authorization": f"Bearer {abc_token}"}

    # 2. Login as XYZ Medical Clinic
    xyz_login = client.post("/api/v1/auth/login", json={
        "email": "admin@xyzmedical.com",
        "password": "ClinicAdmin123!"
    })
    assert xyz_login.status_code == 200
    xyz_token = xyz_login.json()["access_token"]
    xyz_headers = {"Authorization": f"Bearer {xyz_token}"}

    # 3. Get appointments for ABC Dental
    abc_appts_res = client.get("/api/v1/clinic/appointments", headers=abc_headers)
    assert abc_appts_res.status_code == 200
    abc_appts = abc_appts_res.json()
    assert len(abc_appts) > 0
    target_abc_appt_id = abc_appts[0]["id"]

    # 4. Attempt to access ABC's appointment using XYZ Medical credentials
    cross_access_res = client.get(f"/api/v1/clinic/appointments/{target_abc_appt_id}", headers=xyz_headers)
    assert cross_access_res.status_code == 404
    assert "not found in this clinic" in cross_access_res.json()["detail"]

    # 5. Attempt to cancel ABC's appointment using XYZ Medical credentials
    cross_cancel_res = client.post(
        f"/api/v1/clinic/appointments/{target_abc_appt_id}/cancel",
        json={"reason": "Malicious cross tenant cancel"},
        headers=xyz_headers
    )
    assert cross_cancel_res.status_code == 404

def test_tenant_isolation_doctors():
    """
    Ensure doctors cannot be accessed or modified cross-tenant.
    """
    abc_login = client.post("/api/v1/auth/login", json={
        "email": "admin@abcdental.com",
        "password": "ClinicAdmin123!"
    })
    abc_token = abc_login.json()["access_token"]
    abc_headers = {"Authorization": f"Bearer {abc_token}"}

    xyz_login = client.post("/api/v1/auth/login", json={
        "email": "admin@xyzmedical.com",
        "password": "ClinicAdmin123!"
    })
    xyz_token = xyz_login.json()["access_token"]
    xyz_headers = {"Authorization": f"Bearer {xyz_token}"}

    # Get ABC doctor
    abc_docs = client.get("/api/v1/clinic/doctors", headers=abc_headers).json()
    target_doc_id = abc_docs[0]["id"]

    # Attempt cross-access from XYZ
    cross_res = client.get(f"/api/v1/clinic/doctors/{target_doc_id}", headers=xyz_headers)
    assert cross_res.status_code == 404
