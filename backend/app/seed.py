import secrets
from datetime import datetime, date, time, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, get_utc_now
from app.core.security import hash_password
from app.models.platform_admin import PlatformAdmin
from app.models.clinic import (
    Clinic,
    ClinicAdmin,
    ClinicSettings,
    ClinicWidget,
    ClinicIntegration,
    ClinicOnboardingProgress,
)
from app.models.doctor import (
    Doctor,
    DoctorService,
    DoctorSchedule,
    ScheduleBreak,
)
from app.models.service import Service
from app.models.patient import Patient
from app.models.appointment import Appointment, AppointmentStatusHistory

def seed_database():
    db: Session = SessionLocal()
    try:
        # 1. Platform Administrator
        existing_plat_admin = db.query(PlatformAdmin).filter(PlatformAdmin.email == "admin@medislot.com").first()
        if not existing_plat_admin:
            plat_admin = PlatformAdmin(
                email="admin@medislot.com",
                full_name="MediSlot Platform Administrator",
                hashed_password=hash_password("AdminPassword123!"),
                is_active=True
            )
            db.add(plat_admin)
            print("Seeded Platform Administrator: admin@medislot.com / AdminPassword123!")

        # 2. ABC Dental Clinic (Google Calendar integration demo tenant)
        abc_clinic = db.query(Clinic).filter(Clinic.slug == "abc-dental").first()
        if not abc_clinic:
            abc_clinic = Clinic(
                name="ABC Dental Clinic",
                slug="abc-dental",
                clinic_type="Dental Speciality",
                description="Comprehensive dental care including routine consultations, preventive dentistry, cosmetic procedures, and orthodontics.",
                phone="+91 98765 43210",
                email="admin@abcdental.com",
                address="42 Park Avenue, Koramangala",
                city="Bengaluru",
                state="Karnataka",
                country="India",
                timezone="Asia/Kolkata",
                website="https://abcdental.example.com",
                status="ACTIVE",
                onboarding_status="COMPLETED"
            )
            db.add(abc_clinic)
            db.flush()

            abc_admin = ClinicAdmin(
                clinic_id=abc_clinic.id,
                full_name="Dr. Arvind Sharma",
                email="admin@abcdental.com",
                phone="+91 98765 43210",
                hashed_password=hash_password("ClinicAdmin123!"),
                role="ADMIN",
                is_active=True,
                is_verified=True
            )
            db.add(abc_admin)

            abc_settings = ClinicSettings(
                clinic_id=abc_clinic.id,
                booking_lead_time_minutes=30,
                max_booking_horizon_days=30,
                cancellation_notice_hours=4,
                auto_confirm=True,
                payment_required=False,
                default_currency="INR"
            )
            db.add(abc_settings)

            abc_widget = ClinicWidget(
                clinic_id=abc_clinic.id,
                widget_key="mwk_abcdentaldemo1234567890abcdef",
                assistant_name="ABC Dental Assistant",
                welcome_message="Hello! Welcome to ABC Dental Clinic. I can help you book dental consultations, cleanings, or orthodontic appointments.",
                theme_color="#0284c7",
                position="bottom-right",
                is_active=True
            )
            db.add(abc_widget)

            abc_integration = ClinicIntegration(
                clinic_id=abc_clinic.id,
                provider="GOOGLE_CALENDAR",
                status="NOT_CONFIGURED",
                config_data={"type": "google_oauth", "connected_email": None}
            )
            db.add(abc_integration)

            abc_onboarding = ClinicOnboardingProgress(
                clinic_id=abc_clinic.id,
                current_step=8,
                completed_steps=[1, 2, 3, 4, 5, 6, 7, 8],
                is_completed=True
            )
            db.add(abc_onboarding)

            # Services
            s1 = Service(clinic_id=abc_clinic.id, name="General Dental Consultation", description="Comprehensive oral checkup and treatment planning", fee=500.00, duration_minutes=30, is_active=True)
            s2 = Service(clinic_id=abc_clinic.id, name="Teeth Cleaning & Scaling", description="Deep plaque and tartar cleaning by hygienist", fee=1200.00, duration_minutes=45, is_active=True)
            s3 = Service(clinic_id=abc_clinic.id, name="Root Canal Consultation", description="Endodontic assessment and pain management", fee=1500.00, duration_minutes=45, is_active=True)
            s4 = Service(clinic_id=abc_clinic.id, name="Teeth Whitening", description="Cosmetic teeth whitening session", fee=3500.00, duration_minutes=60, is_active=True)
            db.add_all([s1, s2, s3, s4])
            db.flush()

            # Doctors
            d1 = Doctor(clinic_id=abc_clinic.id, full_name="Dr. Arvind Sharma", specialization="Chief Dental Surgeon", qualification="BDS, MDS (Prosthodontics)", experience_years=12, biography="Over 12 years of clinical excellence in restorative and prosthetic dentistry.", is_active=True)
            d2 = Doctor(clinic_id=abc_clinic.id, full_name="Dr. Meera Patel", specialization="Orthodontist & Aesthetic Dentist", qualification="BDS, MDS (Orthodontics)", experience_years=8, biography="Specialist in invisible aligners, braces, and cosmetic smile designs.", is_active=True)
            db.add_all([d1, d2])
            db.flush()

            # Doctor Service links
            for s in [s1, s2, s3, s4]:
                db.add(DoctorService(clinic_id=abc_clinic.id, doctor_id=d1.id, service_id=s.id))
            for s in [s1, s2, s4]:
                db.add(DoctorService(clinic_id=abc_clinic.id, doctor_id=d2.id, service_id=s.id))

            # Doctor Schedules (Monday-Saturday 09:00 - 18:00)
            for doc in [d1, d2]:
                for day in range(6): # Mon-Sat
                    sched = DoctorSchedule(clinic_id=abc_clinic.id, doctor_id=doc.id, day_of_week=day, start_time=time(9, 0), end_time=time(18, 0), is_active=True)
                    db.add(sched)
                    db.flush()
                    db.add(ScheduleBreak(schedule_id=sched.id, start_time=time(13, 0), end_time=time(14, 0), description="Lunch Break"))

            # Seed demo patient and appointment
            pat1 = Patient(clinic_id=abc_clinic.id, full_name="Rahul Verma", phone="+919888877771", email="rahul@example.com")
            db.add(pat1)
            db.flush()

            now = get_utc_now()
            appt1 = Appointment(
                clinic_id=abc_clinic.id,
                reference_number="ABCD-2026-R8T2",
                patient_id=pat1.id,
                doctor_id=d1.id,
                service_id=s1.id,
                start_time=now + timedelta(days=1, hours=2),
                end_time=now + timedelta(days=1, hours=2, minutes=30),
                status="CONFIRMED",
                service_name_snapshot=s1.name,
                service_fee_snapshot=s1.fee,
                service_duration_snapshot=s1.duration_minutes
            )
            db.add(appt1)

            print("Seeded Demo Clinic 1: ABC Dental Clinic (admin@abcdental.com / ClinicAdmin123!)")

        # 3. XYZ Medical Clinic (Mock Clinic REST API demo tenant)
        xyz_clinic = db.query(Clinic).filter(Clinic.slug == "xyz-medical").first()
        if not xyz_clinic:
            xyz_clinic = Clinic(
                name="XYZ Medical Clinic",
                slug="xyz-medical",
                clinic_type="Multi-Specialty Care",
                description="Primary care clinic offering general medicine, pediatrics, cardiology consultations, and preventive health screenings.",
                phone="+91 91234 56789",
                email="admin@xyzmedical.com",
                address="108 Health Boulevard, Indiranagar",
                city="Bengaluru",
                state="Karnataka",
                country="India",
                timezone="Asia/Kolkata",
                website="https://xyzmedical.example.com",
                status="ACTIVE",
                onboarding_status="COMPLETED"
            )
            db.add(xyz_clinic)
            db.flush()

            xyz_admin = ClinicAdmin(
                clinic_id=xyz_clinic.id,
                full_name="Dr. Rajesh Nair",
                email="admin@xyzmedical.com",
                phone="+91 91234 56789",
                hashed_password=hash_password("ClinicAdmin123!"),
                role="ADMIN",
                is_active=True,
                is_verified=True
            )
            db.add(xyz_admin)

            xyz_settings = ClinicSettings(
                clinic_id=xyz_clinic.id,
                booking_lead_time_minutes=60,
                max_booking_horizon_days=30,
                cancellation_notice_hours=6,
                auto_confirm=True,
                payment_required=False,
                default_currency="INR"
            )
            db.add(xyz_settings)

            xyz_widget = ClinicWidget(
                clinic_id=xyz_clinic.id,
                widget_key="mwk_xyzmedicaldemo9876543210fedcba",
                assistant_name="XYZ Health Assistant",
                welcome_message="Welcome to XYZ Medical Clinic! How can I assist you with scheduling a consultation today?",
                theme_color="#0d9488",
                position="bottom-right",
                is_active=True
            )
            db.add(xyz_widget)

            xyz_integration = ClinicIntegration(
                clinic_id=xyz_clinic.id,
                provider="MOCK_CLINIC_REST",
                status="CONNECTED",
                config_data={"system": "XYZ Clinical Suite v3.2", "endpoint": "http://localhost:8000/api/mock-ehr"}
            )
            db.add(xyz_integration)

            xyz_onboarding = ClinicOnboardingProgress(
                clinic_id=xyz_clinic.id,
                current_step=8,
                completed_steps=[1, 2, 3, 4, 5, 6, 7, 8],
                is_completed=True
            )
            db.add(xyz_onboarding)

            # Services
            xs1 = Service(clinic_id=xyz_clinic.id, name="General Physician Consultation", description="Diagnosis and treatment of everyday health conditions and fevers", fee=600.00, duration_minutes=30, is_active=True)
            xs2 = Service(clinic_id=xyz_clinic.id, name="Pediatric Checkup", description="Child health evaluation, growth monitoring, and vaccinations", fee=800.00, duration_minutes=30, is_active=True)
            xs3 = Service(clinic_id=xyz_clinic.id, name="Cardiology Consultation", description="Heart health check, ECG review, and lifestyle management", fee=1800.00, duration_minutes=45, is_active=True)
            xs4 = Service(clinic_id=xyz_clinic.id, name="Executive Annual Health Screening", description="Comprehensive diagnostic screening and doctor review", fee=2500.00, duration_minutes=60, is_active=True)
            db.add_all([xs1, xs2, xs3, xs4])
            db.flush()

            # Doctors
            xd1 = Doctor(clinic_id=xyz_clinic.id, full_name="Dr. Rajesh Nair", specialization="Consultant Physician", qualification="MBBS, MD (Internal Medicine)", experience_years=15, biography="Senior physician with 15 years in managing acute and chronic internal diseases.", is_active=True)
            xd2 = Doctor(clinic_id=xyz_clinic.id, full_name="Dr. Ananya Roy", specialization="Pediatrician", qualification="MBBS, DCH, DNB (Pediatrics)", experience_years=9, biography="Caring pediatrician dedicated to infant, child, and adolescent wellness.", is_active=True)
            db.add_all([xd1, xd2])
            db.flush()

            # Links
            for s in [xs1, xs3, xs4]:
                db.add(DoctorService(clinic_id=xyz_clinic.id, doctor_id=xd1.id, service_id=s.id))
            for s in [xs1, xs2]:
                db.add(DoctorService(clinic_id=xyz_clinic.id, doctor_id=xd2.id, service_id=s.id))

            # Schedules
            for doc in [xd1, xd2]:
                for day in range(5): # Mon-Fri
                    sched = DoctorSchedule(clinic_id=xyz_clinic.id, doctor_id=doc.id, day_of_week=day, start_time=time(9, 30), end_time=time(17, 30), is_active=True)
                    db.add(sched)
                    db.flush()
                    db.add(ScheduleBreak(schedule_id=sched.id, start_time=time(13, 0), end_time=time(14, 0), description="Lunch Break"))

            # Seed demo patient and appointment
            pat2 = Patient(clinic_id=xyz_clinic.id, full_name="Priya Sengupta", phone="+919777766662", email="priya@example.com")
            db.add(pat2)
            db.flush()

            now = get_utc_now()
            appt2 = Appointment(
                clinic_id=xyz_clinic.id,
                reference_number="XYZM-2026-P3M9",
                patient_id=pat2.id,
                doctor_id=xd1.id,
                service_id=xs1.id,
                start_time=now + timedelta(days=2, hours=4),
                end_time=now + timedelta(days=2, hours=4, minutes=30),
                status="CONFIRMED",
                service_name_snapshot=xs1.name,
                service_fee_snapshot=xs1.fee,
                service_duration_snapshot=xs1.duration_minutes
            )
            db.add(appt2)

            print("Seeded Demo Clinic 2: XYZ Medical Clinic (admin@xyzmedical.com / ClinicAdmin123!)")

        db.commit()
        print("Database seed completed successfully!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
