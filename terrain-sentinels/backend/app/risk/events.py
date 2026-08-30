"""
Simple rule-based complex event detection (section 11).

Each detector looks at recent sensor history for a cell and decides whether
a named precursor event should fire. Pure functions -> easy to test and to
explain in the alert reasons list.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta
from app.config import settings


@dataclass
class TimedValue:
    timestamp: datetime
    value: float


def _rate_per_minute(series: list[TimedValue]) -> float:
    """Average rate of change per minute across a short recent series."""
    if len(series) < 2:
        return 0.0
    series = sorted(series, key=lambda tv: tv.timestamp)
    first, last = series[0], series[-1]
    minutes = max((last.timestamp - first.timestamp).total_seconds() / 60.0, 0.01)
    return (last.value - first.value) / minutes


def detect_landslide_precursor(
    rainfall_mm_hr: float | None,
    soil_moisture_pct: float | None,
    tilt_series: list[TimedValue],
    now: datetime,
) -> dict | None:
    """
    Rule: rainfall > threshold AND soil moisture > threshold AND tilt is
    changing rapidly, all within the configured time window.
    """
    window_start = now - timedelta(minutes=settings.LANDSLIDE_WINDOW_MINUTES)
    recent_tilt = [tv for tv in tilt_series if tv.timestamp >= window_start]
    tilt_rate = _rate_per_minute(recent_tilt)

    rainfall_ok = (rainfall_mm_hr or 0) > settings.LANDSLIDE_RAINFALL_MM_HR
    soil_ok = (soil_moisture_pct or 0) > settings.LANDSLIDE_SOIL_MOISTURE_PCT
    tilt_ok = abs(tilt_rate) > settings.LANDSLIDE_TILT_RATE_DEG_PER_MIN

    if rainfall_ok and soil_ok and tilt_ok:
        return {
            "type": "LANDSLIDE_PRECURSOR",
            "reasons": [
                f"Rainfall reached {rainfall_mm_hr:.0f} mm/hr "
                f"(threshold {settings.LANDSLIDE_RAINFALL_MM_HR:.0f} mm/hr)",
                f"Soil moisture reached {soil_moisture_pct:.0f}% "
                f"(threshold {settings.LANDSLIDE_SOIL_MOISTURE_PCT:.0f}%)",
                f"Ground tilt changing at {tilt_rate:+.2f}°/min over the last "
                f"{settings.LANDSLIDE_WINDOW_MINUTES} minutes",
            ],
        }
    return None


def detect_flash_flood_precursor(
    rainfall_series: list[TimedValue],
    water_level_series: list[TimedValue],
    now: datetime,
) -> dict | None:
    """
    Rule: rainfall increasing rapidly AND river/water level increasing
    rapidly, within the configured time window.
    """
    window_start = now - timedelta(minutes=settings.FLASHFLOOD_WINDOW_MINUTES)
    recent_rain = [tv for tv in rainfall_series if tv.timestamp >= window_start]
    recent_water = [tv for tv in water_level_series if tv.timestamp >= window_start]

    rain_rate = _rate_per_minute(recent_rain)
    water_rate = _rate_per_minute(recent_water)

    rain_ok = rain_rate > settings.FLASHFLOOD_RAINFALL_RATE_MM_HR_PER_MIN
    water_ok = water_rate > settings.FLASHFLOOD_WATER_RATE_M_PER_MIN

    if rain_ok and water_ok:
        return {
            "type": "FLASH_FLOOD_PRECURSOR",
            "reasons": [
                f"Rainfall rising at {rain_rate:+.2f} mm/hr per minute",
                f"Water level rising at {water_rate:+.2f} m per minute",
                f"Both sustained over the last {settings.FLASHFLOOD_WINDOW_MINUTES} minutes",
            ],
        }
    return None
