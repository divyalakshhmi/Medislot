from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class ChatMessageOut(BaseModel):
    id: str
    role: str
    content: str
    tool_calls: Optional[List[Dict[str, Any]]] = None
    tool_results: Optional[List[Dict[str, Any]]] = None
    created_at: datetime

class StartSessionRequest(BaseModel):
    widget_key: str
    language: Optional[str] = "en"

class SendMessageRequest(BaseModel):
    session_token: str
    message: str
    language: Optional[str] = "en"

class ChatResponse(BaseModel):
    session_token: str
    reply: str
    booking_state: str
    data: Optional[Dict[str, Any]] = None
    actions: List[Dict[str, Any]] = []
    language: Optional[str] = "en"

class WidgetBootstrapOut(BaseModel):
    clinic_name: str
    assistant_name: str
    welcome_message: str
    theme_color: str
    position: str
    is_active: bool
    services: List[Dict[str, Any]]
    doctors: List[Dict[str, Any]]
