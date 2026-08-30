from pydantic import BaseModel
from datetime import datetime


class VillageOut(BaseModel):
    id: int
    name: str
    population: int
    latitude: float
    longitude: float
    h3_cell: str
    risk_level: str
    risk_score: float

    class Config:
        from_attributes = True


class SensorOut(BaseModel):
    id: str
    name: str
    type: str
    latitude: float
    longitude: float
    h3_cell: str
    status: str
    battery: int
    last_seen: datetime

    class Config:
        from_attributes = True


class SensorReadingOut(BaseModel):
    timestamp: datetime
    value: float
    unit: str

    class Config:
        from_attributes = True


class ShelterOut(BaseModel):
    id: int
    name: str
    latitude: float
    longitude: float
    capacity: int
    current_occupancy: int

    class Config:
        from_attributes = True


class RoadOut(BaseModel):
    id: int
    name: str
    start_node: str
    end_node: str
    distance: float
    risk_status: str

    class Config:
        from_attributes = True


class AlertOut(BaseModel):
    id: int
    village_id: int | None
    alert_type: str
    severity: str
    risk_score: float
    created_at: datetime
    action_window_minutes: int | None
    status: str
    reasons: list[str]

    class Config:
        from_attributes = True


class H3CellStateOut(BaseModel):
    h3_cell: str
    risk_score: float
    risk_level: str
    risk_momentum: float
    terrain_slope_risk: float
    historical_risk: float
    updated_at: datetime

    class Config:
        from_attributes = True


class IncidentOut(BaseModel):
    id: int
    type: str
    location: str
    timestamp: datetime
    severity: str
    description: str
    is_historical: str
    replay_data: dict | None

    class Config:
        from_attributes = True


class SimulationControlIn(BaseModel):
    rainfall_mm_hr: float | None = None
    soil_moisture_pct: float | None = None
    water_level_m: float | None = None
    tilt_deg: float | None = None
    h3_cell: str | None = None  # target a specific cell; defaults to primary demo cell


class SimulationPresetIn(BaseModel):
    preset: str  # NORMAL | HEAVY_RAIN | FLOOD_ESCALATION | LANDSLIDE_PRECURSOR | RESET
