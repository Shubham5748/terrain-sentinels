from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Incident
from app.schemas.schemas import IncidentOut

router = APIRouter()


@router.get("", response_model=list[IncidentOut])
async def list_incidents(historical: bool | None = None, db: AsyncSession = Depends(get_db)):
    query = select(Incident)
    if historical is True:
        query = query.where(Incident.is_historical == "true")
    elif historical is False:
        query = query.where(Incident.is_historical == "false")
    result = await db.execute(query.order_by(Incident.timestamp.desc()))
    return result.scalars().all()


@router.get("/{incident_id}", response_model=IncidentOut)
async def get_incident(incident_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    incident = result.scalar_one_or_none()
    if incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident
