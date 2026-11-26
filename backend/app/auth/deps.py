from typing import Optional
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_token
from app.models.clinic import Clinic, ClinicAdmin, ClinicWidget
from app.models.platform_admin import PlatformAdmin

security = HTTPBearer(auto_error=False)

def get_current_clinic_admin(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> ClinicAdmin:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(credentials.credentials)
        if payload.get("type") != "access" or payload.get("role") not in ["ADMIN", "STAFF"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid token role for clinic administration"
            )
        admin_id = payload.get("sub")
        clinic_id = payload.get("clinic_id")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    admin = db.query(ClinicAdmin).filter(
        ClinicAdmin.id == admin_id,
        ClinicAdmin.clinic_id == clinic_id,
        ClinicAdmin.is_active == True
    ).first()

    if not admin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")

    clinic = db.query(Clinic).filter(Clinic.id == clinic_id).first()
    if not clinic or clinic.status in ["SUSPENDED", "DEACTIVATED"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Clinic account is suspended or inactive"
        )

    return admin

def get_current_platform_admin(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> PlatformAdmin:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing platform administrator credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(credentials.credentials)
        if payload.get("role") != "PLATFORM_ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized for platform administration"
            )
        admin_id = payload.get("sub")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    admin = db.query(PlatformAdmin).filter(
        PlatformAdmin.id == admin_id,
        PlatformAdmin.is_active == True
    ).first()

    if not admin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Platform admin not found or inactive")

    return admin

def resolve_widget_clinic(
    x_widget_key: Optional[str] = Header(None, alias="X-Widget-Key"),
    db: Session = Depends(get_db)
) -> Clinic:
    """
    CRITICAL MULTI-TENANT SECURITY:
    Tenant identity for widget requests is STRICTLY resolved from the public widget key.
    Never trust an arbitrary clinic ID supplied by the browser.
    """
    if not x_widget_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing X-Widget-Key header"
        )

    widget = db.query(ClinicWidget).filter(
        ClinicWidget.widget_key == x_widget_key,
        ClinicWidget.is_active == True
    ).first()

    if not widget:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or deactivated widget key"
        )

    clinic = db.query(Clinic).filter(
        Clinic.id == widget.clinic_id,
        Clinic.status == "ACTIVE"
    ).first()

    if not clinic:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Clinic is not active or suspended"
        )

    return clinic
