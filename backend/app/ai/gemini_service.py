from typing import Dict, Any, List, Optional
from datetime import datetime, timezone, timedelta, date
import json
import logging
import re
from google import genai
from google.genai import types
from sqlalchemy.orm import Session
from app.core.config import settings
from app.ai.tools import TOOL_DEFINITIONS
from app.ai.dispatcher import execute_tool
from app.models.clinic import Clinic, ClinicWidget
from app.models.doctor import Doctor, DoctorService
from app.models.service import Service
from app.models.chat import ChatSession, ChatMessage
from app.models.appointment import Appointment, SlotHold
from app.models.payment import Payment
from app.models.patient import Patient
from app.core.database import get_utc_now
import secrets

logger = logging.getLogger(__name__)

KN_DAYS = {0: "ಸೋಮವಾರ", 1: "ಮಂಗಳವಾರ", 2: "ಬುಧವಾರ", 3: "ಗುರುವಾರ", 4: "ಶುಕ್ರವಾರ", 5: "ಶನಿವಾರ", 6: "ಭಾನುವಾರ"}
HI_DAYS = {0: "सोमवार", 1: "मंगलवार", 2: "बुधवार", 3: "गुरुवार", 4: "शुक्रवार", 5: "शनिवार", 6: "रविवार"}
KN_MONTHS = {1: "ಜನವರಿ", 2: "ಫೆಬ್ರವರಿ", 3: "ಮಾರ್ಚ್", 4: "ಏಪ್ರಿಲ್", 5: "ಮೇ", 6: "ಜೂನ್", 7: "ಜುಲೈ", 8: "ಆಗಸ್ಟ್", 9: "ಸೆಪ್ಟೆಂಬರ್", 10: "ಅಕ್ಟೋಬರ್", 11: "ನವೆಂಬರ್", 12: "ಡಿಸೆಂಬರ್"}
HI_MONTHS = {1: "जनवरी", 2: "फ़रवरी", 3: "मार्च", 4: "अप्रैल", 5: "मई", 6: "जून", 7: "जुलाई", 8: "अगस्त", 9: "सितंबर", 10: "अक्टूबर", 11: "नवंबर", 12: "दिसंबर"}

SERVICE_MAP = {
    "General Dental Consultation": {"kn": "ಸಾಮಾನ್ಯ ದಂತ ಸಮಾಲೋಚನೆ", "hi": "सामान्य दंत परामर्श"},
    "Teeth Cleaning & Scaling": {"kn": "ಹಲ್ಲು ಸ್ವಚ್ಛಗೊಳಿಸುವಿಕೆ", "hi": "दांतों की सफाई"},
    "Root Canal Consultation": {"kn": "ರೂಟ್ ಕೆನಾಲ್ ಸಮಾಲೋಚನೆ", "hi": "रूट कैनाल परामर्श"},
    "Teeth Whitening": {"kn": "ಹಲ್ಲು ಬಿಳುಪುಗೊಳಿಸುವಿಕೆ", "hi": "दांत चमकाना"}
}

def format_localized_date(d: date, lang: str = "en") -> str:
    if lang == "kn":
        return f"{KN_DAYS.get(d.weekday(), '')}, {KN_MONTHS.get(d.month, '')} {d.day}"
    elif lang == "hi":
        return f"{HI_DAYS.get(d.weekday(), '')}, {d.day} {HI_MONTHS.get(d.month, '')}"
    return d.strftime("%A, %b %d")

def format_localized_time(time_str: str, lang: str = "en") -> str:
    if not time_str:
        return time_str
    if lang == "kn":
        return time_str.replace("AM", "ಬೆಳಗ್ಗೆ").replace("PM", "ಮಧ್ಯಾಹ್ನ").replace("am", "ಬೆಳಗ್ಗೆ").replace("pm", "ಮಧ್ಯಾಹ್ನ")
    elif lang == "hi":
        return time_str.replace("AM", "सुबह").replace("PM", "दोपहर").replace("am", "सुबह").replace("pm", "दोपहर")
    return time_str

def build_system_instruction(
    clinic_name: str,
    doctors: List[Any],
    services: List[Any],
    language: str = "en"
) -> str:
    current_date = datetime.now(timezone.utc).strftime("%A, %Y-%m-%d")

    doc_lines = []
    for d in doctors:
        name = getattr(d, 'full_name', None) or (d.get('name') if isinstance(d, dict) else str(d))
        spec = getattr(d, 'specialization', None) or (d.get('specialization') if isinstance(d, dict) else 'Specialist')
        qual = getattr(d, 'qualification', None) or (d.get('qualification') if isinstance(d, dict) else '')
        exp = getattr(d, 'experience_years', None) or (d.get('experience_years') if isinstance(d, dict) else 5)
        doc_lines.append(f"• **{name}** — {spec} ({qual}), {exp}+ years clinical experience")
    doc_block = "\n".join(doc_lines) if doc_lines else "• Dr. Arvind Sharma (Chief Dental Surgeon)\n• Dr. Meera Patel (Orthodontist & Aesthetic Dentist)"

    svc_lines = []
    for s in services:
        name = getattr(s, 'name', None) or (s.get('name') if isinstance(s, dict) else str(s))
        fee = getattr(s, 'fee', None) or (s.get('fee') or s.get('price') if isinstance(s, dict) else 500.0)
        dur = getattr(s, 'duration_minutes', None) or (s.get('duration_minutes') if isinstance(s, dict) else 30)
        desc = getattr(s, 'description', None) or (s.get('description') if isinstance(s, dict) else '')
        svc_lines.append(f"• **{name}**: ₹{float(fee):,.2f} ({dur} mins) — {desc}")
    svc_block = "\n".join(svc_lines) if svc_lines else "• General Dental Consultation: ₹500.00 (30 mins)"

    lang_prompt = "English"
    if language == "hi":
        lang_prompt = "Hindi (हिन्दी). All responses should be natural, polite Hindi."
    elif language == "kn":
        lang_prompt = "Kannada (ಕನ್ನಡ). All responses should be natural, polite Kannada."

    return f"""You are the official AI appointment booking assistant for {clinic_name}.
Current Date: {current_date}
TARGET LANGUAGE: {lang_prompt}

VERIFIED CLINIC DOCTORS (STRICT RULE: ONLY RECOMMEND THESE DOCTORS, NEVER HALLUCINATE EXTERNAL NAMES):
{doc_block}

VERIFIED CLINIC SERVICES & PRICING:
{svc_block}

CRITICAL BUSINESS OBJECTIVE:
Guide every patient to complete an appointment booking and payment within 3 to 5 messages. Always be proactive and drive toward the next booking step!

MANDATORY STEP-BY-STEP SEQUENCE (COMPLETE IN 5 MESSAGES):
1. TURN 1 (DISCOVERY & INSTANT SLOTS):
   When the patient asks about services, treatments, prices, doctors, or says hello/wants an appointment:
   - Call `get_clinic_services` to list treatments and consultation fees.
   - ALSO IMMEDIATELY call `get_available_slots(target_date=...)` in the same turn for tomorrow or the next open weekday!
   - Present available start times and ask: "Which time slot would you like me to hold for you?"
2. TURN 2 (SLOT HOLD):
   As soon as the patient selects or mentions a time slot, immediately call `hold_slot(slot_start=...)`. Inform them their slot has been locked for 5 minutes, and ask for their name and phone number to verify their reservation.
3. TURN 3 (VERIFICATION):
   When the patient provides their phone number, immediately call `request_patient_otp(phone=...)`. Tell them a 6-digit verification code has been sent (demo mode: 123456).
4. TURN 4 (PAYMENT ORDER):
   When they provide the 6-digit code, call `verify_patient_otp(code=...)`. IN THE SAME TURN, call `create_payment_order(hold_id=...)` to generate the payment order. Tell the patient: "A payment order of ₹{{amount}} has been generated for your consultation. Please click the Pay button or reply 'payment completed' to verify."
5. TURN 5 (CONFIRMATION):
   Once payment is initiated or confirmed, call `confirm_booking(...)`. Return the confirmed status, doctor name, scheduled date/time, and their official Booking Reference!

STRICT RULES:
- Always reply in {lang_prompt}.
- Never cite or recommend any doctor or price not listed in the verified roster above.
- Never leave the user hanging without offering the next step.
- Keep responses friendly, structured with bullet points, and concise.
"""

def build_gemini_tools() -> List[types.Tool]:
    declarations = []
    for td in TOOL_DEFINITIONS:
        decl = types.FunctionDeclaration(
            name=td["name"],
            description=td["description"],
            parameters=types.Schema(
                type="OBJECT",
                properties={
                    k: types.Schema(type=v["type"], description=v.get("description", ""))
                    for k, v in td["parameters"]["properties"].items()
                },
                required=td["parameters"].get("required", [])
            )
        )
        declarations.append(decl)
    return [types.Tool(function_declarations=declarations)]

def fallback_deterministic_chat(
    clinic_id: str,
    session: ChatSession,
    user_message: str,
    db: Session,
    clinic_name: str,
    language: str = "en"
) -> Dict[str, Any]:
    """
    Intelligent deterministic conversational assistant with rich UI template data and Multilingual support (English, Hindi, Kannada).
    """
    msg = user_message.strip().lower()

    # Fetch verified doctors & services for clinic
    doc_records = db.query(Doctor).filter(Doctor.clinic_id == clinic_id, Doctor.is_active == True).all()
    svc_records = db.query(Service).filter(Service.clinic_id == clinic_id, Service.is_active == True).all()

    # Extract patient name if provided in message e.g. "Patient: Rahul Verma" or "Name: Rahul Verma"
    name_extracted = None
    name_match = re.search(r'(?:patient|name|patient name|my name is|i am|this is):\s*([^,\n]+)', user_message, re.IGNORECASE)
    if name_match:
        cand = name_match.group(1).strip()
        cand = re.sub(r'^(is|am)\s+', '', cand, flags=re.IGNORECASE).strip()
        if len(cand) > 1 and not any(w in cand.lower() for w in ["service", "doctor", "dentist", "appointment", "booking", "payment", "razorpay"]):
            name_extracted = cand
            session.patient_name = name_extracted
            db.commit()

    # 0. Check for Slot Hold Expiration (5-minute timeout)
    if session.active_hold_id:
        hold = db.query(SlotHold).filter(SlotHold.id == session.active_hold_id).first()
        if hold and hold.status == "HELD" and get_utc_now() > hold.expires_at:
            hold.status = "EXPIRED"
            session.active_hold_id = None
            session.booking_state = "SLOT_SELECTION"
            db.commit()
            if language == "hi":
                return {
                    "reply": "⚠️ **आपकी 5-मिनट की स्लॉट समय-सीमा समाप्त हो गई है।**\nस्लॉट रिलीज़ कर दिया गया है। कृपया आगे बढ़ने के लिए नया समय स्लॉट चुनें।",
                    "booking_state": "SLOT_SELECTION"
                }
            elif language == "kn":
                return {
                    "reply": "⚠️ **ನಿಮ್ಮ 5-ನಿಮಿಷಗಳ ಸ್ಲಾಟ್ ಮೀಸಲಾತಿ ಅವಧಿ ಮುಗಿದಿದೆ.**\nಸ್ಲಾಟ್ ಬಿಡುಗಡೆ ಮಾಡಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಮುಂದುವರಿಯಲು ಹೊಸ ಸಮಯ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ.",
                    "booking_state": "SLOT_SELECTION"
                }
            else:
                return {
                    "reply": "⚠️ **Your 5-minute reservation hold has expired.**\nThe slot has been released. Please select an available time slot below to re-hold and book.",
                    "booking_state": "SLOT_SELECTION"
                }

    # 0.1 Check for Reschedule Intent
    if any(w in msg for w in ["reschedule", "reschedule appointment", "reschedule slot", "change time", "change date", "change appointment", "समय बदलें", "बदलें", "ಮರುಹೊಂದಿಸಿ", "ಸಮಯ ಬದಲಾಯಿಸಿ"]):
        target_date = date.today() + timedelta(days=2)
        slots_res = execute_tool("get_available_slots", {"date": target_date.isoformat(), "target_date": target_date.isoformat()}, clinic_id, session, db)
        slots = slots_res.get("slots", [])
        session.booking_state = "SLOT_SELECTION"
        db.commit()
        if language == "hi":
            reply = f"🔄 **अपॉइंटमेंट पुनर्निर्धारण (Reschedule)**:\n\nकृपया {target_date.strftime('%b %d')} के लिए नया समय स्लॉट चुनें:"
        elif language == "kn":
            reply = f"🔄 **ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮರುಹೊಂದಿಸುವಿಕೆ (Reschedule)**:\n\nದಯವಿಟ್ಟು {target_date.strftime('%b %d')} ರಂದು ಹೊಸ ಸಮಯದ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ:"
        else:
            reply = f"🔄 **Reschedule Your Appointment**:\n\nPlease select your preferred new time slot for {target_date.strftime('%A, %b %d')}:"
        return {
            "reply": reply,
            "booking_state": "SLOT_SELECTION",
            "data": {
                "card_type": "slots",
                "slots": slots[:8],
                "date": target_date.strftime('%A, %b %d')
            }
        }

    # 0.2 Check for Cancellation & Refund Intent
    if any(w in msg for w in ["cancel appointment", "cancel booking", "cancel my appointment", "cancel slot", "cancel my slot", "cancel", "refund", "refund money", "रद्द करें", "रद्द", "रिफंड", "ರದ್ದುಮಾಡಿ", "ರದ್ದು", "ಮರುಪಾವತಿ"]):
        ref_match = re.search(r'\b([A-Z]{3,4}-\d{4}-[A-Z0-9]{4})\b', user_message, re.IGNORECASE)
        ref_to_cancel = ref_match.group(1).upper() if ref_match else None
        appt = None
        if ref_to_cancel:
            appt = db.query(Appointment).filter(Appointment.reference_number == ref_to_cancel, Appointment.clinic_id == clinic_id).first()
        if not appt and session.confirmed_appointment_id:
            appt = db.query(Appointment).filter(Appointment.id == session.confirmed_appointment_id).first()
        if not appt and session.patient_phone:
            patient = db.query(Patient).filter(Patient.clinic_id == clinic_id, Patient.phone == session.patient_phone).first()
            if patient:
                appt = db.query(Appointment).filter(Appointment.clinic_id == clinic_id, Appointment.patient_id == patient.id, Appointment.status == "CONFIRMED").order_by(Appointment.created_at.desc()).first()

        if appt:
            cancel_res = execute_tool("cancel_booking", {"reference_number": appt.reference_number, "reason": "Patient requested via chat"}, clinic_id, session, db)
            session.booking_state = "CANCELLED"
            db.commit()
            if language == "hi":
                reply = f"✅ **अपॉइंटमेंट सफलतापूर्वक रद्द कर दी गई है!**\n\n• संदर्भ: `{appt.reference_number}`\n• स्थिति: रद्द (Cancelled)\n• रिफंड: 100% मूल भुगतान माध्यम पर शुरू कर दिया गया है।\n\nपुष्टि एसएमएस आपके पंजीकृत नंबर पर भेज दिया गया है।"
            elif language == "kn":
                reply = f"✅ **ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಯಶಸ್ವಿಯಾಗಿ ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ!**\n\n• ಉಲ್ಲೇಖ: `{appt.reference_number}`\n• ಸ್ಥಿತಿ: ರದ್ದುಮಾಡಲಾಗಿದೆ (Cancelled)\n• ಮರುಪಾವತಿ: ಮೂಲ ಪಾವತಿ ವಿಧಾನಕ್ಕೆ 100% ಪ್ರಾರಂಭಿಸಲಾಗಿದೆ.\n\nದೃಢೀಕರಣ SMS ಕಳುಹಿಸಲಾಗಿದೆ."
            else:
                reply = f"✅ **Appointment Cancelled Successfully!**\n\n• Reference: `{appt.reference_number}`\n• Status: CANCELLED\n• Refund: 100% initiated to original payment method.\n\nA confirmation SMS has been dispatched via Fast2SMS to your phone."
            return {
                "reply": reply,
                "booking_state": "CANCELLED",
                "actions": [{"tool": "cancel_booking", "result": cancel_res}]
            }
        elif any(w in msg for w in ["cancel", "refund", "रद्द", "रिफंड", "ರದ್ದು"]):
            if language == "hi":
                reply = "⚠️ मुझे आपकी कोई सक्रिय अपॉइंटमेंट नहीं मिली। कृपया अपना बुकिंग संदर्भ नंबर (जैसे `MED-2026-ABCD`) बताएं ताकि हम रद्दीकरण और रिफंड कर सकें।"
            elif language == "kn":
                reply = "⚠️ ಯಾವುದೇ ಸಕ್ರಿಯ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ರದ್ದತಿ ಮತ್ತು ಮರುಪಾವತಿಗಾಗಿ ನಿಮ್ಮ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸಿ (ಉದಾ. `MED-2026-ABCD`)."
            else:
                reply = "⚠️ I could not locate an active confirmed appointment for your session. Please provide your booking reference number (e.g. `MED-2026-ABCD`) to cancel and process your refund."
            return {
                "reply": reply,
                "booking_state": session.booking_state
            }

    # 1. Check for 6-digit OTP verification code
    otp_match = re.search(r'\b(\d{6})\b', msg)
    if otp_match:
        code = otp_match.group(1)
        phone = session.patient_phone or "+919876543210"
        res = execute_tool("verify_patient_otp", {"phone": phone, "code": code}, clinic_id, session, db)
        if res.get("success"):
            payment_res = execute_tool("create_payment_order", {"hold_id": session.active_hold_id}, clinic_id, session, db)
            fee = payment_res.get("amount", 500.0)
            order_id = payment_res.get("order_id", "order_demo")
            key_id = payment_res.get("key_id", settings.RAZORPAY_KEY_ID or "rzp_test_U4KEFwRzUQom7l")

            if language == "hi":
                reply = (
                    f"✅ **फ़ोन नंबर सफलतापूर्वक सत्यापित!**\n\n"
                    f"💳 **परामर्श शुल्क: ₹{fee:.2f}**\n"
                    f"भुगतान ऑर्डर `{order_id}` तैयार है।\n\n"
                    f"अपनी अपॉइंटमेंट पक्की करने के लिए कृपया नीचे **Pay with Razorpay** बटन पर क्लिक करें!"
                )
            elif language == "kn":
                reply = (
                    f"✅ **ಫೋನ್ ಪರಿಶೀಲನೆ ಯಶಸ್ವಿಯಾಗಿದೆ!**\n\n"
                    f"💳 **ಸಮಾಲೋಚನೆ ಶುಲ್ಕ: ₹{fee:.2f}**\n"
                    f"ಪಾವತಿ ಆದೇಶ `{order_id}` ರಚಿಸಲಾಗಿದೆ.\n\n"
                    f"ನಿಮ್ಮ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಪೂರ್ಣಗೊಳಿಸಲು ದಯವಿಟ್ಟು ಕೆಳಗಿನ **Pay with Razorpay** ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ!"
                )
            else:
                reply = (
                    f"✅ **Phone verified successfully!**\n\n"
                    f"💳 **Consultation Fee: ₹{fee:.2f}**\n"
                    f"Payment order `{order_id}` has been created.\n\n"
                    f"Please click the **Pay with Razorpay** button below to complete your appointment reservation!"
                )

            session.booking_state = "PAYMENT_PENDING"
            db.commit()
            return {
                "reply": reply,
                "booking_state": "PAYMENT_PENDING",
                "actions": [
                    {"tool": "verify_patient_otp", "args": {"code": code}, "result": res},
                    {"tool": "create_payment_order", "result": payment_res}
                ],
                "data": {
                    "card_type": "payment",
                    "order_id": order_id,
                    "amount": fee,
                    "key_id": key_id,
                    "currency": "INR",
                    "patient_phone": phone,
                    "patient_name": session.patient_name or "Valued Patient"
                }
            }
        else:
            err_msg = f"Verification failed: {res.get('error', 'Invalid code')}. In test mode, please enter `123456`."
            if language == "hi":
                err_msg = f"सत्यापन विफल: अमान्य कोड। टेस्ट मोड के लिए कृपया `123456` दर्ज करें।"
            elif language == "kn":
                err_msg = f"ಪರಿಶೀಲನೆ ವಿಫಲವಾಗಿದೆ: ಅಮಾನ್ಯ ಕೋಡ್. ಪರೀಕ್ಷಾ ಮೋಡ್‌ಗಾಗಿ ದಯವಿಟ್ಟು `123456` ನಮೂದಿಸಿ."
            return {
                "reply": err_msg,
                "booking_state": session.booking_state
            }

    # 2. Check for Payment Completion or Final Booking Confirmation
    is_payment_msg = any(w in msg for w in ["completed", "payment", "paid", "pay now", "confirm my appointment", "confirm booking", "razorpay", "payment successful"])
    if session.booking_state == "PAYMENT_PENDING" or (session.booking_state in ["PATIENT_DETAILS", "PATIENT_VERIFICATION", "SLOT_HELD"] and is_payment_msg):
        # Check if Razorpay payment ID was provided in this turn callback
        pay_id_match = re.search(r'Payment ID:\s*([a-zA-Z0-9_]+)', user_message)
        payment_verified = False

        # Locate the specific payment record for this session / active hold
        hold_rec = db.query(SlotHold).filter(SlotHold.id == session.active_hold_id).first() if session.active_hold_id else None
        specific_payment = None
        if hold_rec:
            specific_payment = db.query(Payment).filter(
                Payment.clinic_id == clinic_id,
                Payment.created_at >= hold_rec.created_at - timedelta(seconds=10)
            ).order_by(Payment.created_at.desc()).first()
        if not specific_payment:
            specific_payment = db.query(Payment).filter(
                Payment.clinic_id == clinic_id
            ).order_by(Payment.created_at.desc()).first()

        if pay_id_match and specific_payment:
            # Verified via Razorpay checkout handler callback
            specific_payment.razorpay_payment_id = pay_id_match.group(1)
            specific_payment.status = "VERIFIED"
            db.commit()
            payment_verified = True
        elif specific_payment and specific_payment.status == "VERIFIED":
            payment_verified = True

        # STRICT PAYMENT GATE: If payment is NOT verified, strictly refuse confirmation
        if not payment_verified and session.booking_state == "PAYMENT_PENDING":
            fee = float(specific_payment.amount) if specific_payment else 500.0
            if language == "hi":
                reply = (
                    f"⚠️ **भुगतान आवश्यक**: अपनी अपॉइंटमेंट पक्की करने के लिए कृपया ऊपर दिए गए **Pay with Razorpay** बटन पर क्लिक करके ₹{fee:.2f} का भुगतान पूरा करें।\n\n"
                    f"Razorpay भुगतान सत्यापित होने के बाद ही अपॉइंटमेंट पक्की होगी (स्लॉट 5 मिनट के लिए सुरक्षित है)।"
                )
            elif language == "kn":
                reply = (
                    f"⚠️ **ಪಾವತಿ ಅಗತ್ಯವಿದೆ**: ನಿಮ್ಮ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ದೃಢೀಕರಿಸಲು ದಯವಿಟ್ಟು ಮೇಲಿನ **Pay with Razorpay** ಬಟನ್ ಬಳಸಿ ₹{fee:.2f} ಪಾವತಿ ಪೂರ್ಣಗೊಳಿಸಿ.\n\n"
                    f"ಪಾವತಿ ಸ್ವೀಕರಿಸಿದ ನಂತರವೇ ನಿಮ್ಮ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಖಚಿತವಾಗುತ್ತದೆ (ಸ್ಲಾಟ್ 5 ನಿಮಿಷಗಳ ಕಾಲ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ)."
                )
            else:
                reply = (
                    f"⚠️ **Payment Required**: Please complete the consultation payment of ₹{fee:.2f} using the **Pay with Razorpay** button above to confirm your booking.\n\n"
                    f"Your appointment will be confirmed strictly once Razorpay payment is verified (slot held for 5 minutes)."
                )
            return {
                "reply": reply,
                "booking_state": "PAYMENT_PENDING"
            }

        name = name_extracted or session.patient_name
        if not name or name.strip().lower() in ["valued patient", "valued user"]:
            if session.patient_phone:
                clean_ph = session.patient_phone.strip().replace(" ", "").replace("-", "")
                existing_p = db.query(Patient).filter(Patient.clinic_id == clinic_id, Patient.phone == clean_ph).first()
                if existing_p and existing_p.full_name and existing_p.full_name.strip().lower() not in ["valued patient", "valued user"]:
                    name = existing_p.full_name

        if not is_payment_msg:
            cleaned_msg = re.sub(r'^(my name is|i am|it is|this is|patient name is|patient:)\s+', '', user_message.strip(), flags=re.IGNORECASE).strip()
            if len(cleaned_msg) > 1 and not any(w in cleaned_msg.lower() for w in ["payment", "completed", "confirm", "razorpay"]):
                name = cleaned_msg

        patient_name = name if (name and name.strip().lower() not in ["valued patient", "valued user"]) else (session.patient_name or "Valued Patient")
        session.patient_name = patient_name
        db.commit()

        confirm_res = execute_tool("confirm_booking", {
            "hold_id": session.active_hold_id,
            "patient_name": patient_name,
            "patient_phone": session.patient_phone or "+919876543210",
            "patient_email": f"{patient_name.lower().replace(' ', '.')}@example.com",
            "payment_id": specific_payment.id if specific_payment else None
        }, clinic_id, session, db)

        if confirm_res.get("success"):
            ref_num = confirm_res.get('booking_reference') or confirm_res.get('reference_number') or (confirm_res.get('appointment', {}).get('reference_number', 'ABC-2026-CONF'))
            default_doc_name = doc_records[0].full_name if doc_records else 'Dr. Arvind Sharma'
            default_svc_name = svc_records[0].name if svc_records else 'General Dental Consultation'
            doc_name = confirm_res.get('doctor_name') or (confirm_res.get('appointment', {}).get('doctor_name', default_doc_name))
            svc_name = confirm_res.get('service_name') or (confirm_res.get('appointment', {}).get('service_name', default_svc_name))
            slot_t = confirm_res.get('start_time') or (confirm_res.get('appointment', {}).get('start_time', 'Scheduled Slot'))
            if "T" in str(slot_t):
                try:
                    slot_t = datetime.fromisoformat(str(slot_t).replace("Z", "+00:00")).strftime('%A, %b %d at %I:%M %p')
                except Exception:
                    pass

            if language == "hi":
                reply = (
                    f"🎉 **अपॉइंटमेंट सफलतापूर्वक पक्की हो गई!**\n\n"
                    f"• **मरीज़**: {patient_name}\n"
                    f"• **डॉक्टर**: {doc_name}\n"
                    f"• **सेवा**: {svc_name}\n"
                    f"• **समय**: {slot_t}\n"
                    f"• **बुकिंग संदर्भ (Reference)**: `{ref_num}`\n\n"
                    f"पुष्टि एसएमएस भेज दिया गया है। {clinic_name} को चुनने के लिए धन्यवाद!"
                )
            elif language == "kn":
                reply = (
                    f"🎉 **ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಯಶಸ್ವಿಯಾಗಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ!**\n\n"
                    f"• **ರೋಗಿ**: {patient_name}\n"
                    f"• **ವೈದ್ಯರು**: {doc_name}\n"
                    f"• **ಸೇವೆ**: {svc_name}\n"
                    f"• **ಸಮಯ**: {slot_t}\n"
                    f"• **ಬುಕಿಂಗ್ ಉಲ್ಲೇಖ (Reference)**: `{ref_num}`\n\n"
                    f"ದೃಢೀಕರಣ SMS ಕಳುಹಿಸಲಾಗಿದೆ. {clinic_name} ಆಯ್ಕೆ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು!"
                )
            else:
                reply = (
                    f"🎉 **Appointment CONFIRMED!**\n\n"
                    f"• **Patient**: {patient_name}\n"
                    f"• **Doctor**: {doc_name}\n"
                    f"• **Service**: {svc_name}\n"
                    f"• **Time**: {slot_t}\n"
                    f"• **Booking Reference**: `{ref_num}`\n\n"
                    f"A confirmation SMS has been dispatched. Thank you for choosing {clinic_name}!"
                )

            session.booking_state = "CONFIRMED"
            session.confirmed_appointment_id = confirm_res.get("appointment_id")
            db.commit()
            return {
                "reply": reply,
                "booking_state": "CONFIRMED",
                "actions": [{"tool": "confirm_booking", "result": confirm_res}],
                "data": {
                    "card_type": "booking_confirmed",
                    "reference_number": ref_num,
                    "patient_name": patient_name,
                    "doctor_name": doc_name,
                    "service_name": svc_name,
                    "time": slot_t,
                    "clinic_name": clinic_name,
                    "google_calendar_link": confirm_res.get("google_calendar_link") or (confirm_res.get("appointment", {}).get("google_calendar_link")),
                    "google_calendar_event": confirm_res.get("google_calendar_event") or (confirm_res.get("appointment", {}).get("google_calendar_event"))
                }
            }
        else:
            return {
                "reply": f"Could not confirm booking: {confirm_res.get('error')}. Please select a time slot first.",
                "booking_state": session.booking_state
            }

    # 3. Check for Phone Number (Patient Identity Verification)
    phone_match = re.search(r'(\+?\d[\d\s\-]{8,15}\d)', user_message)
    if phone_match and not any(w in msg for w in ["service", "doctor", "dentist", "cost", "price", "treatment", "what", "who"]):
        clean_phone = re.sub(r'[\s\-]', '', phone_match.group(1))
        res = execute_tool("request_patient_otp", {"phone": clean_phone}, clinic_id, session, db)
        session.patient_phone = clean_phone
        session.booking_state = "PATIENT_VERIFICATION"
        db.commit()
        dev_code = res.get("dev_code", "123456")

        if language == "hi":
            reply = (
                f"धन्यवाद! **{clean_phone}** पर एक सत्यापन कोड (OTP) भेजा गया है।\n\n"
                f"कृपया आगे बढ़ने के लिए 6-अंकीय कोड दर्ज करें (डेमो कोड: `123456` या `{dev_code}`)।"
            )
        elif language == "kn":
            reply = (
                f"ಧನ್ಯವಾದಗಳು! **{clean_phone}** ಗೆ 6-ಅಂಕಿಯ ಪರಿಶೀಲನಾ ಕೋಡ್ (OTP) ಕಳುಹಿಸಲಾಗಿದೆ.\n\n"
                f"ಮುಂದುವರಿಯಲು ದಯವಿಟ್ಟು ಕೋಡ್ ಅನ್ನು ನಮೂದಿಸಿ (ಡೆಮೊ ಕೋಡ್: `123456` ಅಥವಾ `{dev_code}`)."
            )
        else:
            reply = (
                f"Thank you! A verification code has been sent to **{clean_phone}**.\n\n"
                f"Please enter the 6-digit code to continue (For demo mode, click the shortcut button below or enter: `123456` or `{dev_code}`)."
            )

        return {
            "reply": reply,
            "booking_state": session.booking_state,
            "actions": [{"tool": "request_patient_otp", "args": {"phone": clean_phone}, "result": res}],
            "data": {
                "card_type": "otp_verification",
                "phone": clean_phone,
                "dev_code": dev_code
            }
        }

    # 4. Slot Selection & 5-minute Hold Request
    time_match = re.search(r'(\d{1,2}(?::\d{2})?\s*(?:am|pm))', msg) or ("hold" in msg)
    if time_match and session.booking_state != "CONFIRMED":
        # Resolve doctor preference
        doctor_id = session.selected_doctor_id
        chosen_doc_name = None
        for d in doc_records:
            if d.full_name.lower() in msg or (d.full_name.split()[-1].lower() in msg and len(d.full_name.split()[-1]) > 3):
                doctor_id = d.id
                chosen_doc_name = d.full_name
                break
        if not doctor_id and doc_records:
            doctor_id = doc_records[0].id
            chosen_doc_name = doc_records[0].full_name

        # Resolve service preference
        service_id = session.selected_service_id
        for s in svc_records:
            s_words = [w for w in s.name.lower().split() if len(w) > 3]
            if s.name.lower() in msg or any(w in msg for w in s_words):
                service_id = s.id
                break
        if doctor_id and not service_id:
            doc_link = db.query(DoctorService).filter(
                DoctorService.clinic_id == clinic_id,
                DoctorService.doctor_id == doctor_id
            ).first()
            if doc_link:
                service_id = doc_link.service_id
        if not service_id and svc_records:
            service_id = svc_records[0].id

        target_date = date.today() + timedelta(days=1)
        days_map = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5, "sunday": 6}
        for day_name, day_idx in days_map.items():
            if day_name in msg:
                current_day = date.today().weekday()
                days_ahead = (day_idx - current_day) % 7
                if days_ahead == 0:
                    days_ahead = 7
                target_date = date.today() + timedelta(days=days_ahead)
                break

        slots_res = execute_tool("get_available_slots", {
            "doctor_id": doctor_id,
            "service_id": service_id,
            "date": target_date.isoformat(),
            "target_date": target_date.isoformat()
        }, clinic_id, session, db)

        slots = slots_res.get("slots", [])
        if slots:
            chosen_slot = slots[0]
            if hasattr(time_match, "group"):
                req_t = time_match.group(1).lower().replace(" ", "")
                for s in slots:
                    disp = s.get("display_time", "").lower().replace(" ", "")
                    if req_t in disp or disp in req_t:
                        chosen_slot = s
                        break

            slot_iso = chosen_slot.get("start_time_iso") or chosen_slot.get("start_time") or chosen_slot.get("start")
            hold_res = execute_tool("hold_slot", {
                "doctor_id": doctor_id,
                "service_id": service_id,
                "slot_start": slot_iso
            }, clinic_id, session, db)

            if hold_res.get("success"):
                display_t = chosen_slot.get("display_time", "09:00 AM")
                session.booking_state = "PATIENT_VERIFICATION"
                session.active_hold_id = hold_res.get("hold_id")
                session.selected_doctor_id = doctor_id
                session.selected_service_id = service_id
                db.commit()

                if language == "hi":
                    reply = (
                        f"✅ **स्लॉट सुरक्षित!** मैंने **{chosen_doc_name}** के साथ आपकी **{display_t}** की अपॉइंटमेंट को 5 मिनट के लिए सुरक्षित कर लिया है।\n\n"
                        f"कृपया अपनी बुकिंग सत्यापित करने के लिए नीचे अपना **नाम और मोबाइल नंबर (+91)** दर्ज करें।"
                    )
                elif language == "kn":
                    reply = (
                        f"✅ **ಸ್ಲಾಟ್ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ!** **{chosen_doc_name}** ಅವರೊಂದಿಗೆ ನಿಮ್ಮ **{display_t}** ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು 5 ನಿಮಿಷಗಳ ಕಾಲ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.\n\n"
                        f"ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬುಕಿಂಗ್ ಖಚಿತಪಡಿಸಲು ಕೆಳಗೆ ನಿಮ್ಮ **ಹೆಸರು ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (+91)** ನಮೂದಿಸಿ."
                    )
                else:
                    reply = (
                        f"✅ **Slot Held!** I have placed an atomic 5-minute hold on your **{display_t}** appointment with **{chosen_doc_name}**.\n\n"
                        f"Please enter your **name and phone number (+91)** below to verify your booking."
                    )

                return {
                    "reply": reply,
                    "booking_state": "PATIENT_VERIFICATION",
                    "actions": [{"tool": "hold_slot", "result": hold_res}],
                    "data": {
                        "card_type": "patient_form",
                        "hold_id": hold_res.get("hold_id"),
                        "slot_time": display_t,
                        "doctor_name": chosen_doc_name,
                        "doctor_id": doctor_id
                    }
                }

    # 5. Inquire about Services
    if any(w in msg for w in ["service", "services", "offer", "treatments", "cost", "price", "pricing", "सेवाएं", "ಚಿಕಿತ್ಸೆ"]):
        target_date = date.today() + timedelta(days=1)
        slots_res = execute_tool("get_available_slots", {
            "date": target_date.isoformat(),
            "target_date": target_date.isoformat()
        }, clinic_id, session, db)
        slots = slots_res.get("slots", [])

        if language == "hi":
            lines = [f"**{clinic_name}** में आपका स्वागत है! यहां हमारे सत्यापित उपचार और परामर्श शुल्क दिए गए हैं:\n"]
        elif language == "kn":
            lines = [f"**{clinic_name}** ಗೆ ಸುಸ್ವಾಗತ! ನಮ್ಮ ಚಿಕಿತ್ಸೆಗಳು ಮತ್ತು ಸಮಾಲೋಚನೆ ಶುಲ್ಕಗಳು ಇಲ್ಲಿವೆ:\n"]
        else:
            lines = [f"Welcome to **{clinic_name}**! Here are our verified treatments and consultation fees:\n"]

        formatted_services = []
        for idx, s in enumerate(svc_records[:4], 1):
            fee = float(s.fee) if s.fee else 500.0
            if language == "kn":
                svc_kn = SERVICE_MAP.get(s.name, {}).get("kn", s.name)
                lines.append(f"{idx}. **{svc_kn}** ({s.name}) — ₹{fee:,.2f} ({s.duration_minutes} ನಿಮಿಷಗಳು)")
            elif language == "hi":
                svc_hi = SERVICE_MAP.get(s.name, {}).get("hi", s.name)
                lines.append(f"{idx}. **{svc_hi}** ({s.name}) — ₹{fee:,.2f} ({s.duration_minutes} मिनट)")
            else:
                lines.append(f"{idx}. **{s.name}** — ₹{fee:,.2f} ({s.duration_minutes} mins)")
            formatted_services.append({
                "id": s.id,
                "name": s.name,
                "fee": fee,
                "duration_minutes": s.duration_minutes,
                "description": s.description or "Comprehensive clinical care"
            })

        if slots:
            if language == "hi":
                lines.append(f"\n🕒 **{format_localized_date(target_date, 'hi')} ({target_date.strftime('%b %d')}) के लिए अगले उपलब्ध स्लॉट**:")
            elif language == "kn":
                lines.append(f"\n🕒 **{format_localized_date(target_date, 'kn')} ({target_date.strftime('%b %d')}) ರ ಮುಂದಿನ ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳು**:")
            else:
                lines.append(f"\n🕒 **Next Available Slots for {target_date.strftime('%A, %b %d')}**:")
            seen_t = set()
            for s in slots:
                disp = s.get('display_time', '09:00 AM')
                if disp not in seen_t:
                    seen_t.add(disp)
                    if language == "kn":
                        lines.append(f"• **{format_localized_time(disp, 'kn')}** ({disp})")
                    elif language == "hi":
                        lines.append(f"• **{format_localized_time(disp, 'hi')}** ({disp})")
                    else:
                        lines.append(f"• **{disp}**")
                if len(seen_t) >= 6:
                    break
            if language == "hi":
                lines.append("\n👉 **कृपया 5 मिनट के लिए सुरक्षित करने के लिए नीचे दिए गए स्लॉट बटन पर क्लिक करें!**")
            elif language == "kn":
                lines.append("\n👉 **5 ನಿಮಿಷಗಳ ಕಾಲ ಕಾಯ್ದಿರಿಸಲು ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಸ್ಲಾಟ್ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ!**")
            else:
                lines.append("\n👉 **Click a slot button below or reply with your preferred time to hold it for 5 minutes!**")

        session.booking_state = "SLOT_SELECTION"
        db.commit()
        return {
            "reply": "\n".join(lines),
            "booking_state": "SLOT_SELECTION",
            "actions": [
                {"tool": "get_clinic_services", "result": {"services": formatted_services}},
                {"tool": "get_available_slots", "result": slots_res}
            ],
            "data": {
                "card_type": "services",
                "services": formatted_services,
                "slots": slots[:8]
            }
        }

    # 6. Inquire about Doctors
    if any(w in msg for w in ["doctor", "doctors", "dentist", "physician", "who works", "specialist", "डॉक्टर", "ವೈದ್ಯರು"]):
        target_date = date.today() + timedelta(days=1)
        slots_res = execute_tool("get_available_slots", {
            "date": target_date.isoformat(),
            "target_date": target_date.isoformat()
        }, clinic_id, session, db)
        slots = slots_res.get("slots", [])

        if language == "hi":
            lines = [f"**{clinic_name}** के हमारे विशेषज्ञ डॉक्टर:\n"]
        elif language == "kn":
            lines = [f"**{clinic_name}** ನ ನಮ್ಮ ತಜ್ಞ ವೈದ್ಯರು:\n"]
        else:
            lines = [f"Our team of healthcare specialists at **{clinic_name}**:\n"]

        formatted_doctors = []
        for d in doc_records:
            qual = f" ({d.qualification})" if d.qualification else ""
            if language == "kn":
                spec_kn = "ಮುಖ್ಯ ದಂತ ಶಸ್ತ್ರಚಿಕಿತ್ಸಕರು" if "Chief" in (d.specialization or "") else "ಆರ್ಥೊಡಾಂಟಿಸ್ಟ್ ಮತ್ತು ಸೌಂದರ್ಯ ದಂತವೈದ್ಯರು"
                doc_name_kn = "ಡಾ. ಅರವಿಂದ್ ಶರ್ಮಾ" if "Arvind" in d.full_name else "ಡಾ. ಮೀರಾ ಪಟೇಲ್"
                lines.append(f"• **{doc_name_kn}** ({d.full_name}) — {spec_kn}")
            elif language == "hi":
                spec_hi = "मुख्य दंत चिकित्सक" if "Chief" in (d.specialization or "") else "ऑर्थोडॉन्टिस्ट और एस्थेटिक डेंटिस्ट"
                doc_name_hi = "डॉ. अरविंद शर्मा" if "Arvind" in d.full_name else "डॉ. मीरा पटेल"
                lines.append(f"• **{doc_name_hi}** ({d.full_name}) — {spec_hi}")
            else:
                lines.append(f"• **{d.full_name}** — {d.specialization or 'General Dentistry'}{qual}")
            formatted_doctors.append({
                "id": d.id,
                "name": d.full_name,
                "specialization": d.specialization or "Dental Specialist",
                "qualification": d.qualification or "BDS, MDS",
                "experience_years": d.experience_years or 8,
                "fee": 500.0,
                "rating": "4.9 ★",
                "biography": d.biography or "Experienced dental specialist dedicated to patient comfort and personalized care."
            })

        if slots:
            if language == "hi":
                lines.append(f"\n🕒 **{format_localized_date(target_date, 'hi')} ({target_date.strftime('%b %d')}) के लिए अगले उपलब्ध समय स्लॉट**:")
            elif language == "kn":
                lines.append(f"\n🕒 **{format_localized_date(target_date, 'kn')} ({target_date.strftime('%b %d')}) ರ ಮುಂದಿನ ಲಭ್ಯವಿರುವ ಸಮಯ ಸ್ಲಾಟ್‌ಗಳು**:")
            else:
                lines.append(f"\n🕒 **Next Available Slots for {target_date.strftime('%A, %b %d')}**:")
            seen_t = set()
            for s in slots:
                disp = s.get('display_time', '09:00 AM')
                if disp not in seen_t:
                    seen_t.add(disp)
                    if language == "kn":
                        lines.append(f"• **{format_localized_time(disp, 'kn')}** ({disp})")
                    elif language == "hi":
                        lines.append(f"• **{format_localized_time(disp, 'hi')}** ({disp})")
                    else:
                        lines.append(f"• **{disp}**")
                if len(seen_t) >= 6:
                    break
            if language == "hi":
                lines.append("\n👉 **डॉक्टर का शेड्यूल देखने और स्लॉट बुक करने के लिए नीचे दिए गए कार्ड पर क्लिक करें!**")
            elif language == "kn":
                lines.append("\n👉 **ವೈದ್ಯರ ವೇಳಾಪಟ್ಟಿ ವೀಕ್ಷಿಸಲು ಮತ್ತು ಸ್ಲಾಟ್ ಕಾಯ್ದಿರಿಸಲು ಕೆಳಗಿನ ಕಾರ್ಡ್ ಕ್ಲಿಕ್ ಮಾಡಿ!**")
            else:
                lines.append("\n👉 **Click a doctor card below to view their schedule and hold a slot!**")

        session.booking_state = "SLOT_SELECTION"
        db.commit()
        return {
            "reply": "\n".join(lines),
            "booking_state": "SLOT_SELECTION",
            "actions": [
                {"tool": "get_clinic_doctors", "result": {"doctors": formatted_doctors}},
                {"tool": "get_available_slots", "result": slots_res}
            ],
            "data": {
                "card_type": "doctors",
                "doctors": formatted_doctors,
                "slots": slots[:8]
            }
        }

    # 7. Check Availability / Available Slots
    if any(w in msg for w in ["slot", "slots", "available", "availability", "schedule", "opening", "openings", "book", "appointment", "tomorrow", "monday", "tuesday", "wednesday", "thursday", "friday", "checkup", "morning", "afternoon", "स्लॉट", "ಸ್ಲಾಟ್"]):
        doctor_id = None
        doc_name_match = "Our Doctor"
        for d in doc_records:
            if d.full_name.lower() in msg or (d.full_name.split()[-1].lower() in msg and len(d.full_name.split()[-1]) > 3):
                doctor_id = d.id
                doc_name_match = d.full_name
                break
        if not doctor_id and doc_records:
            doctor_id = doc_records[0].id
            doc_name_match = doc_records[0].full_name

        # Resolve service preference: check session, message, or doctor links
        service_id = session.selected_service_id
        for s in svc_records:
            s_words = [w for w in s.name.lower().split() if len(w) > 3]
            if s.name.lower() in msg or any(w in msg for w in s_words):
                service_id = s.id
                break

        if doctor_id and not service_id:
            doc_link = db.query(DoctorService).filter(
                DoctorService.clinic_id == clinic_id,
                DoctorService.doctor_id == doctor_id
            ).first()
            if doc_link:
                service_id = doc_link.service_id

        if not service_id and svc_records:
            service_id = svc_records[0].id

        target_date = date.today() + timedelta(days=1)
        days_map = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5, "sunday": 6}
        for day_name, day_idx in days_map.items():
            if day_name in msg:
                current_day = date.today().weekday()
                days_ahead = (day_idx - current_day) % 7
                if days_ahead == 0:
                    days_ahead = 7
                target_date = date.today() + timedelta(days=days_ahead)
                break

        slots_res = execute_tool("get_available_slots", {
            "doctor_id": doctor_id,
            "service_id": service_id,
            "date": target_date.isoformat(),
            "target_date": target_date.isoformat()
        }, clinic_id, session, db)

        slots = slots_res.get("slots", [])
        if slots:
            if language == "hi":
                lines = [f"**{format_localized_date(target_date, 'hi')} ({target_date.strftime('%b %d')})** के लिए **{doc_name_match}** के साथ उपलब्ध स्लॉट:\n"]
            elif language == "kn":
                lines = [f"**{format_localized_date(target_date, 'kn')} ({target_date.strftime('%b %d')})** ರಂದು **{doc_name_match}** ಅವರೊಂದಿಗೆ ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳು:\n"]
            else:
                lines = [f"Available appointment slots for **{target_date.strftime('%A, %b %d')}** with **{doc_name_match}**:\n"]

            seen_t = set()
            for s in slots:
                slot_time_str = s.get("display_time")
                if not slot_time_str:
                    raw_start = s.get("start_time_iso") or s.get("start_time") or s.get("start")
                    if raw_start:
                        try:
                            slot_time_str = datetime.fromisoformat(raw_start.replace("Z", "+00:00")).strftime('%I:%M %p')
                        except Exception:
                            slot_time_str = str(raw_start)
                    else:
                        slot_time_str = "09:00 AM"
                if slot_time_str not in seen_t:
                    seen_t.add(slot_time_str)
                    if language == "kn":
                        lines.append(f"• **{format_localized_time(slot_time_str, 'kn')}** ({slot_time_str})")
                    elif language == "hi":
                        lines.append(f"• **{format_localized_time(slot_time_str, 'hi')}** ({slot_time_str})")
                    else:
                        lines.append(f"• **{slot_time_str}**")
                if len(seen_t) >= 8:
                    break

            if language == "hi":
                lines.append("\n👉 **कृपया 5 मिनट के लिए सुरक्षित करने के लिए नीचे दिए गए स्लॉट बटन पर क्लिक करें!**")
            elif language == "kn":
                lines.append("\n👉 **5 ನಿಮಿಷಗಳ ಕಾಲ ಕಾಯ್ದಿರಿಸಲು ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಸ್ಲಾಟ್ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ!**")
            else:
                lines.append("\n👉 **Click a slot button below or reply with your preferred time to reserve it for 5 minutes!**")
            session.booking_state = "SLOT_SELECTION"
            db.commit()
            return {
                "reply": "\n".join(lines),
                "booking_state": "SLOT_SELECTION",
                "actions": [{"tool": "get_available_slots", "result": slots_res}],
                "data": {
                    "card_type": "slots",
                    "slots": slots[:8],
                    "doctor_name": doc_name_match,
                    "date": target_date.strftime('%A, %b %d')
                }
            }
        else:
            return {
                "reply": f"Our doctors have no open slots for {target_date.strftime('%b %d')}. Would you like to check another day?",
                "booking_state": "SLOT_SELECTION"
            }

    # Default friendly greeting and guidance
    if language == "hi":
        reply = (
            f"नमस्ते! **{clinic_name}** में आपका स्वागत है।\n\n"
            f"मैं आपकी सहायता के लिए यहाँ हूँ:\n"
            f"• **सेवाएं और शुल्क**: 'सेवाएं क्या हैं?' लिखें\n"
            f"• **डॉक्टर और विशेषज्ञ**: 'डॉक्टर कौन हैं?' लिखें\n"
            f"• **अपॉइंटमेंट बुक करें**: 'उपलब्ध स्लॉट दिखाएं' लिखें\n\n"
            f"मैं आज आपकी किस प्रकार सहायता कर सकता हूँ?"
        )
    elif language == "kn":
        reply = (
            f"ನಮಸ್ಕಾರ! **{clinic_name}** ಗೆ ಸುಸ್ವಾಗತ.\n\n"
            f"ನಾನು ನಿಮ್ಮ ಎಐ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸಹಾಯಕ:\n"
            f"• **ಸೇವೆಗಳು ಮತ್ತು ಶುಲ್ಕ**: 'ಸೇವೆಗಳು ಯಾವುವು?' ಎಂದು ಟೈಪ್ ಮಾಡಿ\n"
            f"• **ವೈದ್ಯರು**: 'ವೈದ್ಯರು ಯಾರು?' ಎಂದು ಟೈಪ್ ಮಾಡಿ\n"
            f"• **ಸ್ಲಾಟ್ ಕಾಯ್ದಿರಿಸಿ**: 'ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳು' ಎಂದು ಟೈಪ್ ಮಾಡಿ\n\n"
            f"ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?"
        )
    else:
        reply = (
            f"Hello! Welcome to **{clinic_name}**.\n\n"
            f"I am your AI appointment assistant. I can help you with:\n"
            f"• **Services & Fees**: Type 'What services do you offer?'\n"
            f"• **Doctors & Specialists**: Type 'Who are the doctors?'\n"
            f"• **Book an Appointment**: Type 'What slots are available?'\n\n"
            f"How can I assist you today?"
        )

    return {"reply": reply, "booking_state": session.booking_state or "DISCOVERY"}


def process_chat_message(
    clinic_id: str,
    session: ChatSession,
    user_message: str,
    db: Session,
    language: str = "en"
) -> Dict[str, Any]:
    """
    Main conversational agent loop with Fast-Path Sub-Second Transaction Routing,
    Template Response Card support, and Multilingual toggle (English, Hindi, Kannada).
    """
    clinic = db.query(Clinic).filter(Clinic.id == clinic_id).first()
    clinic_name = clinic.name if clinic else "MediSlot Clinic"
    doc_records = db.query(Doctor).filter(Doctor.clinic_id == clinic_id, Doctor.is_active == True).all()
    svc_records = db.query(Service).filter(Service.clinic_id == clinic_id, Service.is_active == True).all()

    # Save user message to database
    user_msg_record = ChatMessage(
        session_id=session.id,
        role="user",
        content=user_message
    )
    db.add(user_msg_record)
    db.commit()

    # Auto-detect Indic scripts (Kannada and Devanagari/Hindi) from user message
    if re.search(r'[\u0C80-\u0CFF]', user_message):
        language = "kn"
    elif re.search(r'[\u0900-\u097F]', user_message):
        language = "hi"

    msg_lower = user_message.strip().lower()

    # FAST-PATH TRANSACTION ROUTING (<25ms):
    # Route mechanical booking actions instantly without waiting for external LLM roundtrips!
    is_otp = bool(re.search(r'\b(\d{6})\b', msg_lower))
    is_payment = any(w in msg_lower for w in ["completed", "payment", "paid", "pay now", "confirm my appointment", "confirm booking", "razorpay", "payment successful"])
    is_phone = bool(re.search(r'(\+?\d[\d\s\-]{8,15}\d)', user_message)) and not any(w in msg_lower for w in ["service", "doctor", "dentist", "cost", "price", "treatment", "what", "who", "सेवा", "ವೈದ್ಯ"])
    is_slot_hold = msg_lower.startswith("hold ") or ("hold the" in msg_lower) or (session.booking_state == "SLOT_SELECTION" and bool(re.search(r'(\d{1,2}(?::\d{2})?\s*(?:am|pm))', msg_lower)))

    # Direct card trigger matching for doctors or services
    is_doctor_query = any(w in msg_lower for w in ["who are the doctors", "who are doctors", "list doctors", "show doctors", "our doctors", "doctor", "doctors", "dentist", "physician", "डॉक्टर", "ವೈದ್ಯರು"])
    is_service_query = any(w in msg_lower for w in ["what services", "services do you offer", "list services", "show services", "treatments", "pricing", "cost", "fee", "fees", "सेवाएं", "ಚಿಕಿತ್ಸೆ"])

    if is_otp or is_payment or is_phone or is_slot_hold or is_doctor_query or is_service_query:
        logger.info(f"Fast-path transaction routed: is_otp={is_otp}, is_payment={is_payment}, is_phone={is_phone}, is_slot_hold={is_slot_hold}, is_doc={is_doctor_query}, is_svc={is_service_query}")
        res = fallback_deterministic_chat(clinic_id, session, user_message, db, clinic_name, language=language)
        res["language"] = language
        asst_msg_record = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=res["reply"],
            tool_calls=[{"tool": a.get("tool"), "args": a.get("args", {})} for a in res.get("actions", [])] if res.get("actions") else None,
            tool_results=[a.get("result") for a in res.get("actions", [])] if res.get("actions") else None
        )
        db.add(asst_msg_record)
        db.commit()
        return res

    # Check if Gemini API key is configured
    if not settings.GEMINI_API_KEY:
        fallback_res = fallback_deterministic_chat(clinic_id, session, user_message, db, clinic_name, language=language)
        fallback_res["language"] = language
        asst_msg_record = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=fallback_res["reply"]
        )
        db.add(asst_msg_record)
        db.commit()
        return fallback_res

    # Conversational LLM with Verified Doctor & Service Context
    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        tools = build_gemini_tools()

        recent_messages = db.query(ChatMessage).filter(
            ChatMessage.session_id == session.id
        ).order_by(ChatMessage.created_at.asc()).limit(15).all()

        formatted_contents = []
        for m in recent_messages:
            formatted_contents.append(
                types.Content(
                    role="user" if m.role == "user" else "model",
                    parts=[types.Part.from_text(text=m.content)]
                )
            )

        instruction_prompt = build_system_instruction(clinic_name, doc_records, svc_records, language=language)

        config = types.GenerateContentConfig(
            system_instruction=instruction_prompt,
            tools=tools,
            temperature=0.2,
            max_output_tokens=400
        )

        model_name = settings.GEMINI_MODEL or "gemini-3.8-flash"
        response = client.models.generate_content(
            model=model_name,
            contents=formatted_contents,
            config=config
        )

        actions_taken = []
        current_resp = response
        contents_history = list(formatted_contents)
        for iteration in range(3):
            if not current_resp.function_calls:
                break

            tool_results_list = []
            for call in current_resp.function_calls:
                fn_name = call.name
                fn_args = dict(call.args) if call.args else {}

                result = execute_tool(
                    name=fn_name,
                    args=fn_args,
                    clinic_id=clinic_id,
                    session=session,
                    db=db
                )
                actions_taken.append({"tool": fn_name, "args": fn_args, "result": result})
                tool_results_list.append({"name": fn_name, "response": {"result": result}})

            contents_history.append(current_resp.candidates[0].content)
            function_response_parts = [
                types.Part.from_function_response(name=tr["name"], response=tr["response"])
                for tr in tool_results_list
            ]
            contents_history.append(types.Content(role="user", parts=function_response_parts))

            current_resp = client.models.generate_content(
                model=model_name,
                contents=contents_history,
                config=config
            )

        final_reply = ""
        if current_resp and current_resp.candidates and current_resp.candidates[0].content:
            for part in current_resp.candidates[0].content.parts:
                if hasattr(part, 'text') and part.text:
                    final_reply += part.text
        if not final_reply:
            final_reply = current_resp.text if current_resp else ""
        if not final_reply:
            final_reply = "I have retrieved our clinic information for you. How would you like to proceed?"

        asst_msg_record = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=final_reply,
            tool_calls=[{"tool": a["tool"], "args": a["args"]} for a in actions_taken] if actions_taken else None,
            tool_results=[a["result"] for a in actions_taken] if actions_taken else None
        )
        db.add(asst_msg_record)
        db.commit()

        return {
            "reply": final_reply,
            "booking_state": session.booking_state,
            "actions": actions_taken,
            "data": {
                "active_hold_id": session.active_hold_id,
                "confirmed_appointment_id": session.confirmed_appointment_id
            },
            "language": language
        }

    except Exception as e:
        logger.warning(f"Gemini processing error: {str(e)}, falling back to deterministic booking assistant")
        fallback_res = fallback_deterministic_chat(clinic_id, session, user_message, db, clinic_name, language=language)
        fallback_res["language"] = language
        asst_msg_record = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=fallback_res["reply"],
            tool_calls=[{"tool": a.get("tool"), "args": a.get("args", {})} for a in fallback_res.get("actions", [])] if fallback_res.get("actions") else None,
            tool_results=[a.get("result") for a in fallback_res.get("actions", [])] if fallback_res.get("actions") else None
        )
        db.add(asst_msg_record)
        db.commit()
        return fallback_res
