"""
Simulation control endpoints (section 14).

CRITICAL: these endpoints do NOT write to the database or push WebSocket
events directly. They only publish MQTT messages on the same topics real
sensors would use. The normal pipeline (MQTT -> backend -> DB -> risk
engine -> WebSocket) then takes over identically to real hardware, which is
what makes the simulator technically credible.
"""
from datetime import datetime, timezone

from fastapi import APIRouter
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models import Village
from app.mqtt.client import mqtt_manager
from app.config import settings
from app.schemas.schemas import SimulationControlIn, SimulationPresetIn

router = APIRouter()

# Ward 12 is the seeded "already elevated" cell used as the default
# simulation target so the demo flow in section 32 has a clear focal point.
DEFAULT_DEMO_VILLAGE_ID = 12


async def _default_h3_cell() -> str | None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Village).where(Village.id == DEFAULT_DEMO_VILLAGE_ID))
        village = result.scalar_one_or_none()
        return village.h3_cell if village else None


def _publish_reading(sensor_id: str, topic: str, value: float, unit: str, lat: float, lng: float):
    mqtt_manager.publish(
        topic,
        {
            "sensor_id": sensor_id,
            "latitude": lat,
            "longitude": lng,
            "value": value,
            "unit": unit,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )


@router.post("/control")
async def manual_control(payload: SimulationControlIn):
    """Sliders in the frontend call this. Each non-null field publishes one
    MQTT message on the matching sensor topic, using a fixed simulator
    sensor id so readings form a continuous time series per channel."""
    async with AsyncSessionLocal() as db:
        village = None
        if payload.h3_cell is None:
            result = await db.execute(select(Village).where(Village.id == DEFAULT_DEMO_VILLAGE_ID))
            village = result.scalar_one_or_none()
        lat = village.latitude if village else 30.15
        lng = village.longitude if village else 78.40

    published = []
    if payload.rainfall_mm_hr is not None:
        _publish_reading("SIM-RAINFALL", settings.MQTT_TOPIC_RAINFALL, payload.rainfall_mm_hr, "mm/hr", lat, lng)
        published.append("rainfall")
    if payload.soil_moisture_pct is not None:
        _publish_reading("SIM-SOIL", settings.MQTT_TOPIC_SOIL, payload.soil_moisture_pct, "%", lat, lng)
        published.append("soil_moisture")
    if payload.water_level_m is not None:
        _publish_reading("SIM-WATER", settings.MQTT_TOPIC_WATER, payload.water_level_m, "m", lat, lng)
        published.append("water_level")
    if payload.tilt_deg is not None:
        _publish_reading("SIM-TILT", settings.MQTT_TOPIC_TILT, payload.tilt_deg, "deg", lat, lng)
        published.append("tilt")

    return {"published": published, "via": "mqtt"}


PRESETS = {
    "NORMAL": {"rainfall_mm_hr": 5, "soil_moisture_pct": 30, "water_level_m": 1.0, "tilt_deg": 0.2},
    "HEAVY_RAIN": {"rainfall_mm_hr": 55, "soil_moisture_pct": 60, "water_level_m": 2.5, "tilt_deg": 0.4},
    "FLOOD_ESCALATION": {"rainfall_mm_hr": 70, "soil_moisture_pct": 68, "water_level_m": 5.5, "tilt_deg": 0.5},
    "LANDSLIDE_PRECURSOR": {"rainfall_mm_hr": 65, "soil_moisture_pct": 82, "water_level_m": 3.0, "tilt_deg": 4.5},
    "RESET": {"rainfall_mm_hr": 3, "soil_moisture_pct": 22, "water_level_m": 0.8, "tilt_deg": 0.1},
}


@router.post("/preset")
async def apply_preset(payload: SimulationPresetIn):
    """Buttons: NORMAL / HEAVY RAIN / FLOOD ESCALATION / LANDSLIDE PRECURSOR / RESET.
    Publishes the same MQTT messages a slider drag would."""
    values = PRESETS.get(payload.preset.upper())
    if values is None:
        return {"error": f"Unknown preset {payload.preset}"}

    control = SimulationControlIn(**values)
    return await manual_control(control)


@router.post("/run-disaster")
async def run_disaster_simulation():
    """
    RUN DISASTER SIMULATION button (section 32). Publishes a short sequence
    of escalating MQTT messages simulating rainfall -> soil saturation ->
    ground tilt -> critical risk, exactly mirroring section 32 steps 3-6.
    Runs as a fire-and-forget background publish burst; the frontend then
    watches the WebSocket stream for the resulting risk/alert updates.
    """
    import asyncio

    async def escalate():
        # Tuned against app.risk.engine so the sequence actually crosses
        # WATCH -> HIGH -> CRITICAL (>=75) by the final step, matching the
        # section 32 demo flow. Ward 12 is seeded with elevated terrain risk
        # (~60) and historical risk (~30), which the risk engine folds in.
        steps = [
            {"rainfall_mm_hr": 18, "soil_moisture_pct": 38},
            {"rainfall_mm_hr": 40, "soil_moisture_pct": 55, "water_level_m": 2.5},
            {"rainfall_mm_hr": 58, "soil_moisture_pct": 70, "tilt_deg": 1.5},
            {"rainfall_mm_hr": 78, "soil_moisture_pct": 82, "tilt_deg": 4.0, "water_level_m": 4.5},
            {"rainfall_mm_hr": 92, "soil_moisture_pct": 92, "tilt_deg": 8.5, "water_level_m": 6.5},
        ]
        for step in steps:
            await manual_control(SimulationControlIn(**step))
            await asyncio.sleep(4)

    asyncio.create_task(escalate())
    return {"status": "started", "estimated_duration_seconds": 20}
