import secrets
import urllib.request
import urllib.parse
import re
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status, Header, Response
from sqlalchemy.orm import Session
from app.core.database import get_db, get_utc_now
from app.models.clinic import Clinic, ClinicWidget, ClinicSettings
from app.models.doctor import Doctor, DoctorService
from app.models.service import Service
from app.models.appointment import SlotHold, Appointment
from app.models.payment import Payment, PaymentWebhookEvent
from app.models.chat import ChatSession, ChatMessage
from app.schemas.chat import (
    StartSessionRequest,
    SendMessageRequest,
    ChatResponse,
    WidgetBootstrapOut,
)
from app.schemas.payment import CreatePaymentOrderRequest, VerifyPaymentRequest
from app.ai.gemini_service import process_chat_message
from app.integrations.razorpay_client import razorpay_service
from app.booking.workflow import confirm_appointment_booking

router = APIRouter(prefix="/public", tags=["Public Widget & Chatbot API"])

@router.get("/widget/{widget_key}")
def get_widget_bootstrap(
    widget_key: str,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    CRITICAL: Tenant resolution strictly via widget_key.
    Never trust arbitrary clinic IDs.
    """
    widget = db.query(ClinicWidget).filter(
        ClinicWidget.widget_key == widget_key,
        ClinicWidget.is_active == True
    ).first()

    if not widget:
        raise HTTPException(status_code=404, detail="Widget key not found or deactivated")

    clinic = db.query(Clinic).filter(Clinic.id == widget.clinic_id, Clinic.status == "ACTIVE").first()
    if not clinic:
        raise HTTPException(status_code=403, detail="Clinic is currently inactive")

    services = db.query(Service).filter(Service.clinic_id == clinic.id, Service.is_active == True).all()
    doctors = db.query(Doctor).filter(Doctor.clinic_id == clinic.id, Doctor.is_active == True).all()
    settings = db.query(ClinicSettings).filter(ClinicSettings.clinic_id == clinic.id).first()

    return {
        "clinic": {
            "name": clinic.name,
            "type": clinic.clinic_type,
            "description": clinic.description,
            "address": f"{clinic.address}, {clinic.city}, {clinic.state}".strip(", "),
            "phone": clinic.phone,
            "email": clinic.email,
            "timezone": clinic.timezone
        },
        "widget": {
            "assistant_name": widget.assistant_name,
            "welcome_message": widget.welcome_message,
            "theme_color": widget.theme_color,
            "position": widget.position
        },
        "booking_rules": {
            "payment_required": settings.payment_required if settings else False,
            "currency": settings.default_currency if settings else "INR"
        },
        "services": [{
            "id": s.id,
            "name": s.name,
            "fee": float(s.fee),
            "duration_minutes": s.duration_minutes,
            "description": s.description
        } for s in services],
        "doctors": [{
            "id": d.id,
            "name": d.full_name,
            "specialization": d.specialization,
            "qualification": d.qualification,
            "experience_years": d.experience_years
        } for d in doctors]
    }

@router.post("/chat/sessions")
def start_chat_session(
    req: StartSessionRequest,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    widget = db.query(ClinicWidget).filter(
        ClinicWidget.widget_key == req.widget_key,
        ClinicWidget.is_active == True
    ).first()

    if not widget:
        raise HTTPException(status_code=404, detail="Invalid widget key")

    clinic = db.query(Clinic).filter(Clinic.id == widget.clinic_id, Clinic.status == "ACTIVE").first()
    if not clinic:
        raise HTTPException(status_code=403, detail="Clinic account is not active")

    session_token = f"sess_{secrets.token_hex(24)}"
    expires_at = get_utc_now() + timedelta(hours=2)

    session = ChatSession(
        clinic_id=clinic.id,
        session_token=session_token,
        booking_state="DISCOVERY",
        booking_intent={},
        expires_at=expires_at
    )
    db.add(session)
    db.flush()

    # Add initial welcome message from assistant with guided 4-step booking journey
    lang = getattr(req, "language", "en") or "en"
    if lang == "hi":
        welcome_text = (
            f"नमस्ते! **{clinic.name}** में आपका स्वागत है 👋\n\n"
            f"सरल और त्वरित बुकिंग के लिए इन 4 चरणों का पालन करें:\n"
            f"1️⃣ **डॉक्टर या सेवा चुनें**: नीचे दिए गए त्वरित बटन पर क्लिक करें।\n"
            f"2️⃣ **समय स्लॉट चुनें**: अपना पसंदीदा स्लॉट 5 मिनट के लिए सुरक्षित करें।\n"
            f"3️⃣ **नाम और मोबाइल (+91)**: त्वरित 6-अंकीय OTP से सत्यापित करें।\n"
            f"4️⃣ **Razorpay भुगतान**: सुरक्षित ऑनलाइन भुगतान करें और तुरंत पुष्टि टिकट प्राप्त करें!\n\n"
            f"आज मैं आपकी क्या सहायता कर सकता हूँ?"
        )
    elif lang == "kn":
        welcome_text = (
            f"ನಮಸ್ಕಾರ! **{clinic.name}** ಗೆ ಸುಸ್ವಾಗತ 👋\n\n"
            f"ಸುಲಭ ಮತ್ತು ಸುಗಮ ಬುಕಿಂಗ್‌ಗಾಗಿ ಈ 4 ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ:\n"
            f"1️⃣ **ವೈದ್ಯರು ಅಥವಾ ಸೇವೆ ಆಯ್ಕೆಮಾಡಿ**: ಕೆಳಗಿನ ಬಟನ್‌ಗಳನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ.\n"
            f"2️⃣ **ಸಮಯದ ಸ್ಲಾಟ್ ಆರಿಸಿ**: ನಿಮ್ಮ ಅನುಕೂಲಕರ ಸ್ಲಾಟ್ 5 ನಿಮಿಷಗಳ ಕಾಲ ಕಾಯ್ದಿರಿಸಲಾಗುತ್ತದೆ.\n"
            f"3️⃣ **ಹೆಸರು ಮತ್ತು ಮೊಬೈಲ್ (+91)**: 6-ಅಂಕಿಯ OTP ಮೂಲಕ ಪರಿಶೀಲನೆ.\n"
            f"4️⃣ **Razorpay ಪಾವತಿ**: ಸುರಕ್ಷಿತ ಆನ್‌ಲೈನ್ ಪಾವತಿ ಮಾಡಿ ತಕ್ಷಣ ದೃಢೀಕರಣ ಪಡೆಯಿರಿ!\n\n"
            f"ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?"
        )
    else:
        welcome_text = (
            f"Hello! Welcome to **{clinic.name}** 👋\n\n"
            f"Follow these 4 simple steps for a smooth booking journey:\n"
            f"1️⃣ **Choose Doctor / Service**: Click the quick buttons below or ask about our team.\n"
            f"2️⃣ **Select a Time Slot**: Pick your preferred time (held for 5 minutes).\n"
            f"3️⃣ **Enter Name & Mobile (+91)**: Verify with a quick 6-digit OTP.\n"
            f"4️⃣ **Complete Payment**: Pay securely via Razorpay for instant confirmation!\n\n"
            f"How can I assist you with your appointment today?"
        )

    welcome_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=welcome_text
    )
    db.add(welcome_msg)
    db.commit()

    return {
        "session_token": session_token,
        "assistant_name": widget.assistant_name,
        "welcome_message": welcome_text,
        "theme_color": widget.theme_color,
        "booking_state": "DISCOVERY",
        "language": lang
    }

@router.get("/chat/sessions/{session_token}")
def get_session_history(
    session_token: str,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    session = db.query(ChatSession).filter(ChatSession.session_token == session_token).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    messages = db.query(ChatMessage).filter(ChatMessage.session_id == session.id).order_by(ChatMessage.created_at.asc()).all()

    return {
        "session_token": session.session_token,
        "booking_state": session.booking_state,
        "active_hold_id": session.active_hold_id,
        "confirmed_appointment_id": session.confirmed_appointment_id,
        "messages": [{
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "created_at": m.created_at.isoformat()
        } for m in messages]
    }

@router.post("/chat/messages")
def send_chat_message(
    req: SendMessageRequest,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    session = db.query(ChatSession).filter(ChatSession.session_token == req.session_token).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session expired or not found")

    if get_utc_now() > session.expires_at:
        raise HTTPException(status_code=400, detail="Chat session has expired. Please refresh the page.")

    # Process message through Gemini AI + local tool dispatcher
    result = process_chat_message(
        clinic_id=session.clinic_id,
        session=session,
        user_message=req.message.strip(),
        db=db,
        language=getattr(req, "language", "en") or "en"
    )

    return {
        "session_token": session.session_token,
        "reply": result.get("reply", ""),
        "booking_state": result.get("booking_state", session.booking_state),
        "actions": result.get("actions", []),
        "data": result.get("data", {}),
        "language": result.get("language", getattr(req, "language", "en") or "en")
    }

@router.post("/payments/create-order")
def create_payment_order(
    req: CreatePaymentOrderRequest,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    hold = db.query(SlotHold).filter(SlotHold.id == req.slot_hold_id).first()
    if not hold or hold.status != "HELD":
        raise HTTPException(status_code=400, detail="Active slot hold not found or already expired")

    if get_utc_now() > hold.expires_at:
        raise HTTPException(status_code=400, detail="Slot hold has expired. Please select a slot again.")

    service = db.query(Service).filter(Service.id == hold.service_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    fee = float(service.fee)
    order = razorpay_service.create_order(
        amount_in_rupees=fee,
        receipt=f"rcpt_{hold.id[:10]}"
    )

    # Record payment entry
    payment = Payment(
        clinic_id=hold.clinic_id,
        razorpay_order_id=order["id"],
        amount=fee,
        currency="INR",
        status="CREATED"
    )
    db.add(payment)
    db.commit()

    return {
        "order_id": order["id"],
        "amount": order["amount"],
        "currency": order["currency"],
        "key_id": order.get("key_id", "rzp_test_simulated_key"),
        "service_name": service.name,
        "fee": fee
    }

@router.post("/payments/verify")
def verify_payment(
    req: VerifyPaymentRequest,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    hold = db.query(SlotHold).filter(SlotHold.id == req.slot_hold_id).first()
    if not hold:
        raise HTTPException(status_code=404, detail="Slot hold not found")

    is_valid = razorpay_service.verify_payment_signature(
        order_id=req.razorpay_order_id,
        payment_id=req.razorpay_payment_id,
        signature=req.razorpay_signature
    )

    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid payment signature. Payment verification failed.")

    payment = db.query(Payment).filter(Payment.razorpay_order_id == req.razorpay_order_id).first()
    if payment:
        payment.razorpay_payment_id = req.razorpay_payment_id
        payment.razorpay_signature = req.razorpay_signature
        payment.status = "VERIFIED"
        db.commit()

    return {
        "success": True,
        "message": "Payment verified successfully.",
        "payment_id": payment.id if payment else None,
        "order_id": req.razorpay_order_id
    }

@router.get("/tts")
def stream_text_to_speech(
    text: str = Query(..., description="Text to speak aloud"),
    lang: str = Query("en", description="Language code: en, hi, kn")
):
    """
    High-quality Neural Text-to-Speech audio streaming service for Kannada (kn), Hindi (hi), and English (en).
    Directly streams native MP3 audio so regional languages sound natural and authentic on any OS.
    """
    clean_text = (text or "").strip()
    # Strip markdown syntax, URLs, brackets, emojis, and symbols
    clean_text = re.sub(r'https?://\S+', '', clean_text)
    clean_text = re.sub(r'[\u2600-\u27BF\U0001F300-\U0001FAFF]', '', clean_text)
    clean_text = re.sub(r'[*_#`~>•|➔✓🔒📋🔐💳🎉:]', ' ', clean_text)

    # Phonetic normalization for crisp Kannada / Hindi audio
    if lang == "kn":
        # Remove parenthetical Latin text that confuses regional TTS engines
        clean_text = re.sub(r'\([a-zA-Z0-9\s.:]+\)', '', clean_text)
        clean_text = clean_text.replace("Dr. Arvind Sharma", "ಡಾಕ್ಟರ್ ಅರವಿಂದ್ ಶರ್ಮಾ")
        clean_text = clean_text.replace("Dr. Meera Patel", "ಡಾಕ್ಟರ್ ಮೀರಾ ಪಟೇಲ್")
        clean_text = clean_text.replace("Dr.", "ಡಾಕ್ಟರ್ ")
        clean_text = clean_text.replace("ABC Dental Clinic", "ಎಬಿಸಿ ಡೆಂಟಲ್ ಕ್ಲಿನಿಕ್")
        clean_text = clean_text.replace("AM", "ಬೆಳಗ್ಗೆ")
        clean_text = clean_text.replace("PM", "ಮಧ್ಯಾಹ್ನ")
        clean_text = clean_text.replace("₹", "ರೂಪಾಯಿ ")
        target_tl = "kn"
    elif lang == "hi":
        clean_text = re.sub(r'\([a-zA-Z0-9\s.:]+\)', '', clean_text)
        clean_text = clean_text.replace("Dr. Arvind Sharma", "डॉक्टर अरविंद शर्मा")
        clean_text = clean_text.replace("Dr. Meera Patel", "डॉक्टर मीरा पटेल")
        clean_text = clean_text.replace("Dr.", "डॉक्टर ")
        clean_text = clean_text.replace("ABC Dental Clinic", "एबीसी डेंटल क्लिनिक")
        clean_text = clean_text.replace("AM", "सुबह")
        clean_text = clean_text.replace("PM", "दोपहर")
        clean_text = clean_text.replace("₹", "रुपये ")
        target_tl = "hi"
    else:
        clean_text = clean_text.replace("₹", "Rupees ")
        target_tl = "en-IN"

    clean_text = re.sub(r'\s+', ' ', clean_text).strip()
    if not clean_text:
        return Response(content=b"", media_type="audio/mpeg")

    # Limit to first 250 characters for responsive conversational audio
    clean_text = clean_text[:250]

    try:
        url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl={target_tl}&client=tw-ob&q={urllib.parse.quote(clean_text)}"
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": "https://translate.google.com/"
            }
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            audio_bytes = resp.read()
            return Response(
                content=audio_bytes,
                media_type="audio/mpeg",
                headers={
                    "Cache-Control": "public, max-age=86400",
                    "Content-Disposition": "inline"
                }
            )
    except Exception as e:
        logger = logging.getLogger(__name__)
        logger.warning(f"TTS fetch error: {e}")
        return Response(status_code=500, content=f"TTS error: {str(e)}")
