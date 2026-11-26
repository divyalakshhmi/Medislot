<div align="center">

# 🏥 MediSlot
### Enterprise Multi-Tenant AI Clinic Appointment Booking Platform

[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://postgresql.org)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI_GenAI-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev)
[![Google Calendar](https://img.shields.io/badge/Google_Calendar-API_v3-4285F4?style=for-the-badge&logo=google-calendar&logoColor=white)](https://developers.google.com/calendar)
[![Razorpay](https://img.shields.io/badge/Razorpay-Payment_Gateway-0C2340?style=for-the-badge&logo=razorpay&logoColor=2563EB)](https://razorpay.com)

<p align="center">
  <strong>Autonomous AI Multilingual Booking Assistant • Atomic 5-Minute Slot Holds • Google Calendar Sync • Multi-Tenant RBAC • Real-Time Analytics</strong>
</p>

[Quick Start](#-quick-start) •
[Features](#-key-features) •
[Architecture](#-system-architecture) •
[Embed Widget](#-embeddable-ai-chat-widget) •
[Demo Credentials](#-demo-accounts--portals) •
[Deployment](#-production-deployment-render--neon)

</div>

---

## 🌟 Overview

**MediSlot** is a complete, enterprise-ready multi-tenant SaaS platform built for healthcare practices, dental clinics, and specialized doctor networks. It bridges modern clinic management with an autonomous conversational AI booking assistant that talks to patients in **English, Hindi, and Kannada**, verifies phone numbers with OTP, books and reschedules time slots, syncs events directly to doctor calendars, and accepts payments via Razorpay.

---

## 🚀 Key Features

### 🤖 Autonomous Multilingual AI Booking Assistant
- **Triple Language Support**: Fluent voice and chat in **English**, **हिन्दी (Hindi)**, and **ಕನ್ನಡ (Kannada)**.
- **Speech-to-Text (STT) & Neural Voice (TTS)**: Continuous voice input with native pronunciation streaming.
- **Deterministic Tool Calling**: Backed by Google Gemini GenAI SDK (`google-genai`) with strictly enforced function tools.
- **Smart Intent Routing**: Instant detection of Doctor searches, Service queries, Time slots, Cancellations, Reschedules, and Refunds.

### ⏱️ Atomic 5-Minute Concurrency Slot Holding
- Prevents double bookings under heavy traffic using transactional row-level locking (`SELECT ... FOR UPDATE`).
- Holds reservations for exactly 5 minutes with a live countdown timer before releasing or confirming.

### 📅 Automatic Google Calendar Sync (API v3)
- Real OAuth 2.0 connection per clinic.
- When an appointment is confirmed, it is automatically pushed to the doctor's Google Calendar with timezone accuracy, patient contact info, and meet details.

### 💳 Payments & Indian SMS Gateway
- **Razorpay Integration**: Supports UPI QR, Cards, NetBanking, and Wallets with HMAC-SHA256 signature verification.
- **Fast2SMS / Twilio Gateway**: Instant 6-digit OTP delivery and SMS confirmation receipts.

### 🏢 Multi-Tenant Isolation & Portals
- **Tenant Partitioning**: Strict logical separation of clinic data by `clinic_id`.
- **Clinic Admin Portal**: 8-step Onboarding Wizard, Doctor caselists, Custom schedules, Breaks, Services, and Integrations.
- **Platform Superadmin Portal**: Cross-tenant visibility, clinic activation/suspension, and macro analytics.

---

## 📐 System Architecture

```text
                                 ┌─────────────────────────────────┐
                                 │    Patient / Public Web App     │
                                 │   (Vite + React 18 + Tailwind)  │
                                 └───────────────┬─────────────────┘
                                                 │
                                                 ▼
┌───────────────────────────┐        ┌───────────────────────────────┐
│   Clinic Admin Portal     │        │  Autonomous AI Chat Widget    │
│  & Platform Superadmin    │◄──────►│  (Doctors, Slots, OTP, Pay)   │
│  (Role-Based Dashboard)   │        └───────────────┬───────────────┘
└─────────────┬─────────────┘                        │
              │                                      │
              ▼                                      ▼
┌────────────────────────────────────────────────────────────────────┐
│                    FastAPI Backend (REST API v1)                   │
│   ├── Multi-Tenant Isolation & JWT Auth Refresh Queue              │
│   ├── Deterministic Availability Engine & 5-Min Row Holds          │
│   ├── Google Gemini GenAI Tool Dispatcher                          │
│   ├── Google Calendar API v3 Event Sync Adapter                    │
│   └── Razorpay & Fast2SMS Gateways                                 │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                  PostgreSQL Database Engine (v16)                  │
│   ├── Clinics, Admins, Doctors, Schedules, Services, Breaks        │
│   ├── Row-Locked Slot Holds & Confirmed Appointment Tickets        │
│   └── Audit Logs, Chat Sessions & Payment Transactions             │
└────────────────────────────────────────────────────────────────────┘
```

---

## ⚡ Quick Start

### Prerequisites
- **Python 3.12+**
- **Node.js 18+** & npm
- **Docker Desktop** (for local PostgreSQL)

---

### 1️⃣ Start the PostgreSQL Database
```bash
# Run PostgreSQL container on port 5432:
docker compose up -d
```

---

### 2️⃣ Start the FastAPI Backend
```bash
# Navigate to backend directory:
cd backend

# Create & activate a virtual environment (optional but recommended):
python -m venv venv
venv\Scripts\activate       # On Windows
# source venv/bin/activate  # On Linux/macOS

# Install dependencies:
pip install -r requirements.txt

# Run migrations and seed default database accounts:
python -m app.seed

# Start the development server:
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
> 📖 Interactive Swagger API Docs will be available at: **[http://localhost:8000/docs](http://localhost:8000/docs)**

---

### 3️⃣ Start the React Frontend Portal
```bash
# In a new terminal, navigate to frontend:
cd frontend

# Install packages:
npm install

# Start Vite dev server:
npm run dev
```
> 🌐 The Clinic Portal & Website will open at: **[http://localhost:5173](http://localhost:5173)**

---

## 🔐 Demo Accounts & Portals

### 1. Platform Super-Administrator
* **URL**: [http://localhost:5173/platform/login](http://localhost:5173/platform/login)
* **Email**: `admin@medislot.com`
* **Password**: `AdminPassword123!`
* **Capabilities**: System overview, cross-tenant clinic activations/suspensions, global analytics.

### 2. Clinic Portals
* **URL**: [http://localhost:5173/login](http://localhost:5173/login)

| Clinic | Email | Password | Features |
| :--- | :--- | :--- | :--- |
| **Polali Clinic** | `keerthankotian05@gmail.com` | `ClinicAdmin123!` | Active Google Calendar Sync |
| **ABC Dental** | `admin@abcdental.com` | `ClinicAdmin123!` | Pre-populated doctors, 21 bookings |
| **XYZ Medical** | `admin@xyzmedical.com` | `ClinicAdmin123!` | REST adapter demo clinic |

---

## 🩺 Embeddable AI Chat Widget

You can embed the MediSlot AI Assistant on **any website** (WordPress, HTML, Next.js, Shopify) using two lines of code:

```html
<!-- Place before closing </body> tag -->
<div id="medislot-widget" data-widget-key="YOUR_CLINIC_WIDGET_KEY"></div>
<script src="http://localhost:8000/static/widget.js"></script>
```

> **Demo Widget Keys**:
> - ABC Dental: `mwk_abcdentaldemo1234567890abcdef`
> - XYZ Medical: `mwk_xyzmedicaldemo9876543210fedcba`

---

## 🚀 Production Deployment (Render + Neon)

The repository includes a ready-to-deploy **`render.yaml`** blueprint for Render.

### Easiest 100% Free Production Stack:
1. **Database**: Create a permanent free PostgreSQL database at **[Neon.tech](https://neon.tech/)** (never expires).
2. **Web & Frontend**:
   - Push this repository to GitHub.
   - Go to **[Render.com](https://render.com/)** ➔ **New +** ➔ **Blueprint**.
   - Select your GitHub repo. Render will automatically configure the FastAPI service and Vite static site!
   - Paste your Neon `DATABASE_URL` in the Render environment variables.
3. **Google OAuth**: Add your live backend callback URL (`https://your-backend.onrender.com/api/v1/clinic/integrations/google/callback`) to Google Cloud Console.

---

## 🧪 Automated Testing

MediSlot comes with a comprehensive pytest test suite covering authentication, tenant isolation, concurrent slot holding, and booking lifecycles:

```bash
cd backend
pytest -v
```

---

## 📁 Repository Structure

```text
MediSlot/
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── adapters/         # Google Calendar, DB, and Mock REST Adapters
│   │   ├── ai/               # Gemini AI Service, Function Tools, Dispatcher
│   │   ├── api/v1/           # Appointments, Clinic, Doctors, Patients, Schedules
│   │   ├── auth/             # JWT Authentication, Refresh Token Queue, RBAC
│   │   ├── booking/          # Availability Engine & 5-Min Slot Hold Logic
│   │   ├── core/             # Database session, Pydantic Config, Security
│   │   ├── integrations/     # Fast2SMS, Razorpay, Twilio Clients
│   │   └── models/           # SQLAlchemy Data Models
│   ├── static/               # Standalone embeddable widget.js & test pages
│   └── tests/                # Automated pytest test suite
├── frontend/                 # React 18 + Vite + Tailwind Web Application
│   ├── src/
│   │   ├── context/          # Auth Context with automatic session persistence
│   │   ├── layouts/          # Clinic, Platform, and Public Layouts
│   │   ├── pages/            # Dashboard, Appointments, Doctors, Onboarding
│   │   └── services/         # Axios API client with refresh interceptors
├── docs/                     # Full technical architecture & API specifications
├── docker-compose.yml        # Local PostgreSQL container configuration
├── render.yaml               # 1-Click production cloud deployment blueprint
└── README.md                 # Project documentation
```

---

## 📄 License
This project is licensed under the MIT License.
