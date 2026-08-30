from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Alert
from app.schemas.schemas import AlertOut

router = APIRouter()


@router.get("", response_model=list[AlertOut])
async def list_alerts(status: str | None = None, db: AsyncSession = Depends(get_db)):
    query = select(Alert).order_by(Alert.created_at.desc())
    if status:
        query = query.where(Alert.status == status)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/{alert_id}/dismiss", response_model=AlertOut)
async def dismiss_alert(alert_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = "dismissed"
    await db.commit()
    await db.refresh(alert)
    return alert
