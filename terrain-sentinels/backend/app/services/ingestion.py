"""
Core real-time ingestion pipeline (section 13):

MQTT -> Backend -> Database -> Risk Engine -> WebSocket -> Frontend

This module is the single place that turns one incoming sensor reading into
every downstream effect: persisted reading, updated H3 cell risk, updated
village risk, possible complex-event detection, possible alert creation,
and WebSocket broadcasts for each of those.
"""
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.models import Sensor, SensorReading, Village, H3CellState, Alert
from app.config import settings
from app.risk.engine import SensorSnapshot, compute_risk_score, classify_risk, compute_momentum, compute_action_window_minutes
from app.risk.events import detect_landslide_precursor, detect_flash_flood_precursor, TimedValue
from app.risk.explain import build_alert_reasons
from app.websocket.manager import ws_manager

logger = logging.getLogger("terrain.ingestion")

SENSOR_TYPE_TOPIC_MAP = {
    settings.MQTT_TOPIC_RAINFALL: "rainfall",
    settings.MQTT_TOPIC_SOIL: "soil_moisture",
    settings.MQTT_TOPIC_WATER: "water_level",
    settings.MQTT_TOPIC_TILT: "tilt",
}


async def handle_incoming_reading(topic: str, payload: dict):
    """Entry point called by the MQTT manager for every message on
    terrain/sensors/*. Runs the full pipeline in its own DB session."""
    sensor_type = SENSOR_TYPE_TOPIC_MAP.get(topic)
    if sensor_type is None:
        logger.warning("Unknown topic %s, dropping message", topic)
        return

    sensor_id = payload.get("sensor_id")
    value = payload.get("value")
    unit = payload.get("unit", "")
    if sensor_id is None or value is None:
        logger.warning("Malformed payload missing sensor_id/value: %s", payload)
        return

    async with AsyncSessionLocal() as db:
        sensor = await _get_or_create_sensor(db, sensor_id, sensor_type, payload)

        reading = SensorReading(
            sensor_id=sensor.id,
            timestamp=datetime.now(timezone.utc),
            value=float(value),
            unit=unit,
        )
        db.add(reading)
        sensor.last_seen = datetime.now(timezone.utc)
        sensor.status = "online"
        await db.commit()

        await ws_manager.broadcast(
            "sensor_reading",
            {
                "sensor_id": sensor.id,
                "type": sensor_type,
                "value": value,
                "unit": unit,
                "h3_cell": sensor.h3_cell,
                "timestamp": reading.timestamp.isoformat(),
            },
        )
        await ws_manager.broadcast(
            "event_stream",
            {
                "timestamp": reading.timestamp.strftime("%H:%M:%S"),
                "source": sensor.id,
                "channel": sensor_type.upper().replace("_", " "),
                "message": f"{value}{unit}",
            },
        )

        await recompute_cell_risk(db, sensor.h3_cell)


async def _get_or_create_sensor(db: AsyncSession, sensor_id: str, sensor_type: str, payload: dict) -> Sensor:
    result = await db.execute(select(Sensor).where(Sensor.id == sensor_id))
    sensor = result.scalar_one_or_none()
    if sensor:
        return sensor

    from app.geospatial.h3_utils import latlng_to_cell

    lat = payload.get("latitude", 30.1)
    lng = payload.get("longitude", 78.4)
    sensor = Sensor(
        id=sensor_id,
        name=sensor_id,
        type=sensor_type,
        latitude=lat,
        longitude=lng,
        h3_cell=latlng_to_cell(lat, lng),
        status="online",
    )
    db.add(sensor)
    await db.flush()
    return sensor


async def _latest_value(db: AsyncSession, h3_cell: str, sensor_type: str) -> float | None:
    result = await db.execute(
        select(SensorReading.value)
        .join(Sensor, Sensor.id == SensorReading.sensor_id)
        .where(Sensor.h3_cell == h3_cell, Sensor.type == sensor_type)
        .order_by(SensorReading.timestamp.desc())
        .limit(1)
    )
    row = result.first()
    return row[0] if row else None


async def _recent_series(db: AsyncSession, h3_cell: str, sensor_type: str, minutes: int) -> list[TimedValue]:
    since = datetime.now(timezone.utc) - timedelta(minutes=minutes)
    result = await db.execute(
        select(SensorReading.timestamp, SensorReading.value)
        .join(Sensor, Sensor.id == SensorReading.sensor_id)
        .where(
            Sensor.h3_cell == h3_cell,
            Sensor.type == sensor_type,
            SensorReading.timestamp >= since,
        )
        .order_by(SensorReading.timestamp.asc())
    )
    return [TimedValue(timestamp=ts, value=val) for ts, val in result.all()]


async def recompute_cell_risk(db: AsyncSession, h3_cell: str):
    """Recompute risk for one H3 cell after new data arrives, update its
    state row, cascade to any village in that cell, run event detection,
    and broadcast everything that changed."""
    rainfall = await _latest_value(db, h3_cell, "rainfall")
    soil = await _latest_value(db, h3_cell, "soil_moisture")
    water = await _latest_value(db, h3_cell, "water_level")
    tilt = await _latest_value(db, h3_cell, "tilt")

    result = await db.execute(select(H3CellState).where(H3CellState.h3_cell == h3_cell))
    cell_state = result.scalar_one_or_none()
    if cell_state is None:
        cell_state = H3CellState(h3_cell=h3_cell)
        db.add(cell_state)
        await db.flush()

    snapshot = SensorSnapshot(
        rainfall_mm_hr=rainfall,
        soil_moisture_pct=soil,
        water_level_m=water,
        tilt_deg=tilt,
        terrain_slope_risk=cell_state.terrain_slope_risk,
        historical_risk=cell_state.historical_risk,
    )
    breakdown = compute_risk_score(snapshot)
    new_level = classify_risk(breakdown.weighted_total)

    previous_score = cell_state.risk_score
    momentum = compute_momentum(previous_score, breakdown.weighted_total)

    cell_state.previous_risk_score = previous_score
    cell_state.risk_score = breakdown.weighted_total
    cell_state.risk_level = new_level
    cell_state.risk_momentum = momentum
    cell_state.updated_at = datetime.now(timezone.utc)
    await db.commit()

    momentum_per_minute = momentum / max(settings.MOMENTUM_WINDOW_MINUTES, 1)
    action_window = compute_action_window_minutes(breakdown.weighted_total, momentum_per_minute)

    await ws_manager.broadcast(
        "risk_update",
        {
            "h3_cell": h3_cell,
            "risk_score": round(breakdown.weighted_total, 1),
            "risk_level": new_level,
            "risk_momentum": momentum,
            "action_window_minutes": action_window,
            "breakdown": breakdown.as_dict(),
        },
    )

    await _cascade_to_villages(db, h3_cell, breakdown.weighted_total, new_level, momentum, action_window)

    tilt_series = await _recent_series(db, h3_cell, "tilt", settings.LANDSLIDE_WINDOW_MINUTES)
    landslide = detect_landslide_precursor(rainfall, soil, tilt_series, datetime.now(timezone.utc))

    rainfall_series = await _recent_series(db, h3_cell, "rainfall", settings.FLASHFLOOD_WINDOW_MINUTES)
    water_series = await _recent_series(db, h3_cell, "water_level", settings.FLASHFLOOD_WINDOW_MINUTES)
    flash_flood = detect_flash_flood_precursor(rainfall_series, water_series, datetime.now(timezone.utc))

    event = landslide or flash_flood
    if event:
        await _create_alert(
            db, h3_cell, breakdown, new_level, momentum, action_window,
            event_type=event["type"], event_reasons=event["reasons"],
            tilt=tilt, rainfall=rainfall, soil=soil,
        )
    elif new_level in ("HIGH", "CRITICAL"):
        await _create_alert(
            db, h3_cell, breakdown, new_level, momentum, action_window,
            event_type="RISK_THRESHOLD", event_reasons=None,
            tilt=tilt, rainfall=rainfall, soil=soil,
        )


async def _cascade_to_villages(db, h3_cell, score, level, momentum, action_window):
    result = await db.execute(select(Village).where(Village.h3_cell == h3_cell))
    villages = result.scalars().all()
    for village in villages:
        village.risk_score = score
        village.risk_level = level
    await db.commit()
    if villages:
        await ws_manager.broadcast(
            "village_update",
            {
                "h3_cell": h3_cell,
                "villages": [
                    {"id": v.id, "name": v.name, "risk_score": round(score, 1), "risk_level": level}
                    for v in villages
                ],
            },
        )


async def _create_alert(db, h3_cell, breakdown, level, momentum, action_window, event_type, event_reasons, tilt, rainfall, soil):
    # avoid spamming duplicate active alerts for the same cell+type within a short time
    recent_cutoff = datetime.now(timezone.utc) - timedelta(minutes=5)
    result = await db.execute(
        select(Alert).where(
            Alert.alert_type == event_type,
            Alert.status == "active",
            Alert.created_at >= recent_cutoff,
        )
    )
    if result.scalars().first() is not None:
        return  # already have a fresh active alert of this type recently

    village_result = await db.execute(select(Village).where(Village.h3_cell == h3_cell).limit(1))
    village = village_result.scalar_one_or_none()

    terrain_note = "high" if breakdown.terrain_slope_sub >= 50 else "moderate"
    reasons = build_alert_reasons(
        breakdown=breakdown,
        rainfall_mm_hr=rainfall,
        soil_moisture_pct=soil,
        tilt_deg=tilt,
        tilt_change_deg=tilt,
        momentum=momentum,
        momentum_window_minutes=settings.MOMENTUM_WINDOW_MINUTES,
        terrain_note=terrain_note,
        event_reasons=event_reasons,
    )

    alert = Alert(
        village_id=village.id if village else None,
        alert_type=event_type,
        severity=level,
        risk_score=breakdown.weighted_total,
        action_window_minutes=action_window,
        status="active",
        reasons=reasons,
    )
    db.add(alert)
    await db.commit()
    await db.refresh(alert)

    await ws_manager.broadcast(
        "alert",
        {
            "id": alert.id,
            "h3_cell": h3_cell,
            "village": village.name if village else None,
            "village_id": village.id if village else None,
            "population": village.population if village else None,
            "alert_type": alert.alert_type,
            "severity": alert.severity,
            "risk_score": round(alert.risk_score, 1),
            "action_window_minutes": alert.action_window_minutes,
            "reasons": alert.reasons,
            "created_at": alert.created_at.isoformat(),
        },
    )
    await ws_manager.broadcast(
        "event_stream",
        {
            "timestamp": alert.created_at.strftime("%H:%M:%S"),
            "source": "ALERT ENGINE",
            "channel": alert.alert_type,
            "message": f"severity {alert.severity}, risk {alert.risk_score:.0f}",
        },
    )

    if village and level in ("HIGH", "CRITICAL"):
        await _recommend_evacuation(db, village, alert)


async def _recommend_evacuation(db, village, alert):
    from app.models import Shelter, Road
    from app.routing.graph_router import build_graph, find_nearest_available_shelter

    roads_result = await db.execute(select(Road))
    roads = roads_result.scalars().all()
    shelters_result = await db.execute(select(Shelter))
    shelters = shelters_result.scalars().all()

    graph = build_graph(roads)
    village_node = f"village:{village.id}"
    result = find_nearest_available_shelter(graph, village_node, shelters, village.population)

    if result is None:
        await ws_manager.broadcast(
            "evacuation_recommendation",
            {"village_id": village.id, "village": village.name, "status": "no_shelter_available"},
        )
        return

    shelter, route = result
    await ws_manager.broadcast(
        "evacuation_recommendation",
        {
            "village_id": village.id,
            "village": village.name,
            "population": village.population,
            "shelter": shelter,
            "route": {
                "path": route.path,
                "distance_km": route.total_distance_km,
                "time_minutes": route.total_time_minutes,
            },
            "status": "ok",
        },
    )
    await ws_manager.broadcast(
        "event_stream",
        {
            "timestamp": alert.created_at.strftime("%H:%M:%S"),
            "source": "RESPONSE ENGINE",
            "channel": "EVACUATION",
            "message": f"{village.name} -> {shelter['name']} ({route.total_time_minutes} min)",
        },
    )
