from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Sensor, SensorReading
from app.schemas.schemas import SensorOut, SensorReadingOut

router = APIRouter()


@router.get("", response_model=list[SensorOut])
async def list_sensors(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Sensor))
    return result.scalars().all()


@router.get("/{sensor_id}", response_model=SensorOut)
async def get_sensor(sensor_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Sensor).where(Sensor.id == sensor_id))
    sensor = result.scalar_one_or_none()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found")
    return sensor


@router.get("/{sensor_id}/history", response_model=list[SensorReadingOut])
async def get_sensor_history(
    sensor_id: str,
    hours: int = Query(default=6, ge=1, le=168),
    db: AsyncSession = Depends(get_db),
):
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    result = await db.execute(
        select(SensorReading)
        .where(SensorReading.sensor_id == sensor_id, SensorReading.timestamp >= since)
        .order_by(SensorReading.timestamp.asc())
    )
    return result.scalars().all()
