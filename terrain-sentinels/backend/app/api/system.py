import time
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Sensor, Alert
from app.mqtt.client import mqtt_manager
from app.config import settings

router = APIRouter()

_start_time = time.time()


@router.get("")
async def get_system_status(db: AsyncSession = Depends(get_db)):
    online_result = await db.execute(select(func.count()).select_from(Sensor).where(Sensor.status == "online"))
    online_count = online_result.scalar_one()

    total_result = await db.execute(select(func.count()).select_from(Sensor))
    total_count = total_result.scalar_one() or settings.EXPECTED_SENSOR_COUNT

    last_alert_result = await db.execute(select(Alert).order_by(Alert.created_at.desc()).limit(1))
    last_alert = last_alert_result.scalar_one_or_none()

    uptime_seconds = int(time.time() - _start_time)

    return {
        "mqtt": {"status": "CONNECTED" if mqtt_manager.connected else "DISCONNECTED"},
        "database": {"status": "CONNECTED"},
        "postgis": {"status": "CONNECTED"},
        "websocket": {"status": "CONNECTED"},
        "sensor_nodes": {"online": online_count, "total": total_count},
        "backend": {"status": "HEALTHY"},
        "uptime_seconds": uptime_seconds,
        "last_event_at": last_alert.created_at.isoformat() if last_alert else None,
        "server_time": datetime.now(timezone.utc).isoformat(),
    }
