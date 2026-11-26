# MediSlot Local Development & Setup Guide

This guide explains how to start and operate the entire MediSlot system locally.

---

## 1. System Requirements

- **Python 3.11+** (Tested on Python 3.12)
- **Node.js 18+** (Tested on Node v22)
- **PostgreSQL 15+** or **Docker**

---

## 2. Infrastructure Setup (Handled Automatically)

The local PostgreSQL container was initialized with:
```bash
docker run -d --name medislot-postgres \
  -e POSTGRES_DB=medislot \
  -e POSTGRES_USER=medislot \
  -e POSTGRES_PASSWORD=medislot_secret_pwd \
  -p 5432:5432 --restart unless-stopped postgres:16-alpine
```

Or via Docker Compose:
```bash
docker compose up -d db
```

---

## 3. Database Migrations & Initial Seed

Run database migrations and populate demo clinics:
```bash
cd backend
python -m alembic upgrade head
python -m app.seed
```

This seeds:
- **Platform Administrator**: `admin@medislot.com` / `AdminPassword123!`
- **Demo Clinic 1 (ABC Dental)**: `admin@abcdental.com` / `ClinicAdmin123!` (Google Calendar adapter)
- **Demo Clinic 2 (XYZ Medical)**: `admin@xyzmedical.com` / `ClinicAdmin123!` (Mock Clinic REST adapter)

---

## 4. Starting the Services

### Start Backend API Server
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Base: `http://localhost:8000`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`
- Static Widget Script: `http://localhost:8000/static/widget.js`
- Test HTML Page: `http://localhost:8000/static/test-widget.html`

### Start Frontend Application
```bash
cd frontend
npm run dev
```
- Public Marketing Site: `http://localhost:5173/`
- Clinic Login: `http://localhost:5173/login`
- Platform Admin Login: `http://localhost:5173/platform/login`
- Clinic Registration: `http://localhost:5173/register`

---

## 5. Running the Automated Test Suite

```bash
cd backend
python -m pytest -v
```
All 8 automated test suites verify registration, tenant isolation, availability calculations, 5-minute atomic slot holds, concurrency locks, and full end-to-end acceptance workflows.
