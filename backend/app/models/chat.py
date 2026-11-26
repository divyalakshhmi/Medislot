import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy import String, Text, ForeignKey, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, get_utc_now

class ChatSession(Base, TimestampMixin):
    __tablename__ = "chat_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    clinic_id: Mapped[str] = mapped_column(String(36), ForeignKey("clinics.id", ondelete="CASCADE"), index=True, nullable=False)
    session_token: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    patient_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("patients.id", ondelete="SET NULL"), nullable=True)
    
    # Workflow state: DISCOVERY, SERVICE_SELECTED, DOCTOR_SELECTED, SLOT_SELECTED, SLOT_HELD, PATIENT_VERIFICATION, PATIENT_DETAILS, PAYMENT_REQUIRED, PAYMENT_VERIFIED, CONFIRMED
    booking_state: Mapped[str] = mapped_column(String(50), default="DISCOVERY", index=True, nullable=False)
    booking_intent: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    
    selected_service_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    selected_doctor_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    selected_slot_time: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    active_hold_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    patient_phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    confirmed_appointment_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    messages: Mapped[List["ChatMessage"]] = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan", order_by="ChatMessage.created_at")

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("chat_sessions.id", ondelete="CASCADE"), index=True, nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False) # user, assistant, system, tool
    content: Mapped[str] = mapped_column(Text, default="", nullable=False)
    tool_calls: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)
    tool_results: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=get_utc_now, nullable=False)

    session: Mapped["ChatSession"] = relationship("ChatSession", back_populates="messages")
