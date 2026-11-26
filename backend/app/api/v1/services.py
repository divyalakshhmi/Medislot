from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.clinic import ClinicAdmin
from app.models.service import Service
from app.schemas.service import ServiceCreate, ServiceUpdate, ServiceOut
from app.auth.deps import get_current_clinic_admin

router = APIRouter(prefix="/clinic/services", tags=["Service Management"])

@router.get("", response_model=List[ServiceOut])
def list_services(
    active_only: bool = Query(False),
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Service).filter(Service.clinic_id == admin.clinic_id)
    if active_only:
        query = query.filter(Service.is_active == True)
    return query.order_by(Service.name).all()

@router.post("", response_model=ServiceOut, status_code=status.HTTP_201_CREATED)
def create_service(
    req: ServiceCreate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    service = Service(
        clinic_id=admin.clinic_id,
        name=req.name.strip(),
        description=req.description,
        fee=req.fee,
        duration_minutes=req.duration_minutes,
        is_active=req.is_active
    )
    db.add(service)
    db.commit()
    db.refresh(service)
    return service

@router.get("/{service_id}", response_model=ServiceOut)
def get_service(
    service_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.clinic_id == admin.clinic_id
    ).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.patch("/{service_id}", response_model=ServiceOut)
def update_service(
    service_id: str,
    req: ServiceUpdate,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.clinic_id == admin.clinic_id
    ).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    update_data = req.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(service, field, val)

    db.commit()
    db.refresh(service)
    return service

@router.delete("/{service_id}")
def delete_service(
    service_id: str,
    admin: ClinicAdmin = Depends(get_current_clinic_admin),
    db: Session = Depends(get_db)
):
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.clinic_id == admin.clinic_id
    ).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    service.is_active = False
    db.commit()
    return {"message": "Service deactivated successfully", "id": service_id}
