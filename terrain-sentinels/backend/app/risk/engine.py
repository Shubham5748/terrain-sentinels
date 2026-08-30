"""
Transparent, rule-based risk scoring engine.

No AI/ML. Every score is a weighted sum of normalized sub-scores so it can
always be explained (see `explain.py`).
"""
from dataclasses import dataclass
from app.config import settings


@dataclass
class SensorSnapshot:
    """Latest known raw values for one H3 cell. Any field can be None if that
    sensor type has never reported for this cell (fine — contributes 0)."""
    rainfall_mm_hr: float | None = None
    soil_moisture_pct: float | None = None
    water_level_m: float | None = None
    tilt_deg: float | None = None
    terrain_slope_risk: float = 20.0   # static 0-100, seeded per cell (section 7)
    historical_risk: float = 10.0      # static 0-100, seeded per cell


def _clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))


def normalize_rainfall(mm_hr: float | None) -> float:
    if mm_hr is None:
        return 0.0
    return _clamp((mm_hr / settings.RAINFALL_MAX_MM_HR) * 100)


def normalize_soil_moisture(pct: float | None) -> float:
    if pct is None:
        return 0.0
    return _clamp((pct / settings.SOIL_MOISTURE_MAX_PCT) * 100)


def normalize_water_level(meters: float | None) -> float:
    if meters is None:
        return 0.0
    return _clamp((meters / settings.WATER_LEVEL_MAX_M) * 100)


def normalize_tilt(deg: float | None) -> float:
    if deg is None:
        return 0.0
    return _clamp((deg / settings.TILT_MAX_DEG) * 100)


@dataclass
class RiskBreakdown:
    rainfall_sub: float
    soil_moisture_sub: float
    water_level_sub: float
    ground_movement_sub: float
    terrain_slope_sub: float
    historical_sub: float
    weighted_total: float

    def as_dict(self) -> dict:
        return {
            "rainfall": round(self.rainfall_sub, 1),
            "soil_moisture": round(self.soil_moisture_sub, 1),
            "water_level": round(self.water_level_sub, 1),
            "ground_movement": round(self.ground_movement_sub, 1),
            "terrain_slope": round(self.terrain_slope_sub, 1),
            "historical": round(self.historical_sub, 1),
            "total": round(self.weighted_total, 1),
        }


def compute_risk_score(snapshot: SensorSnapshot) -> RiskBreakdown:
    """Compute the 0-100 weighted risk score from a sensor snapshot."""
    w = settings.RISK_WEIGHTS

    rainfall_sub = normalize_rainfall(snapshot.rainfall_mm_hr)
    soil_sub = normalize_soil_moisture(snapshot.soil_moisture_pct)
    water_sub = normalize_water_level(snapshot.water_level_m)
    tilt_sub = normalize_tilt(snapshot.tilt_deg)
    terrain_sub = _clamp(snapshot.terrain_slope_risk)
    historical_sub = _clamp(snapshot.historical_risk)

    total = (
        rainfall_sub * w["rainfall"]
        + soil_sub * w["soil_moisture"]
        + water_sub * w["water_level"]
        + tilt_sub * w["ground_movement"]
        + terrain_sub * w["terrain_slope"]
        + historical_sub * w["historical"]
    )

    return RiskBreakdown(
        rainfall_sub=rainfall_sub,
        soil_moisture_sub=soil_sub,
        water_level_sub=water_sub,
        ground_movement_sub=tilt_sub,
        terrain_slope_sub=terrain_sub,
        historical_sub=historical_sub,
        weighted_total=_clamp(total),
    )


def classify_risk(score: float) -> str:
    if score >= settings.RISK_THRESHOLD_HIGH:
        return "CRITICAL"
    if score >= settings.RISK_THRESHOLD_WATCH:
        return "HIGH"
    if score >= settings.RISK_THRESHOLD_SAFE:
        return "WATCH"
    return "SAFE"


def compute_momentum(previous_score: float, current_score: float) -> float:
    """Risk momentum = points change since last window (section 9)."""
    return round(current_score - previous_score, 1)


def compute_action_window_minutes(
    current_score: float, momentum_per_minute: float
) -> int | None:
    """
    Estimate minutes until the zone crosses the CRITICAL threshold, based on
    the current rate of change (section 10). Returns None if risk is not
    rising toward critical (already critical, or momentum <= 0).
    """
    threshold = settings.ACTION_WINDOW_CRITICAL_THRESHOLD
    if current_score >= threshold:
        return 0
    if momentum_per_minute <= 0:
        return None
    minutes = (threshold - current_score) / momentum_per_minute
    if minutes <= 0 or minutes > 24 * 60:  # ignore absurd/very long estimates
        return None
    return round(minutes)
