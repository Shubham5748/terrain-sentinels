"""
Generates the "WHY THIS ALERT?" explanation (section 12) from actual
computed values. Never hard-coded strings with fake numbers.
"""
from app.risk.engine import RiskBreakdown


def build_alert_reasons(
    breakdown: RiskBreakdown,
    rainfall_mm_hr: float | None,
    soil_moisture_pct: float | None,
    tilt_deg: float | None,
    tilt_change_deg: float | None,
    momentum: float,
    momentum_window_minutes: int,
    terrain_note: str,
    event_reasons: list[str] | None = None,
) -> list[str]:
    reasons: list[str] = []

    if event_reasons:
        reasons.extend(event_reasons)

    if rainfall_mm_hr is not None and breakdown.rainfall_sub > 20:
        reasons.append(f"Rainfall reached {rainfall_mm_hr:.0f} mm/hr")

    if soil_moisture_pct is not None and breakdown.soil_moisture_sub > 20:
        reasons.append(f"Soil moisture reached {soil_moisture_pct:.0f}%")

    if tilt_deg is not None and tilt_change_deg is not None and abs(tilt_change_deg) > 0.1:
        reasons.append(f"Ground tilt increased by {tilt_change_deg:.1f}°")

    if breakdown.terrain_slope_sub >= 50:
        reasons.append(f"The zone has {terrain_note} terrain susceptibility")

    if momentum > 0:
        reasons.append(
            f"Risk increased by {momentum:.0f} points in the last "
            f"{momentum_window_minutes} minutes"
        )

    if not reasons:
        reasons.append("Composite risk score crossed the alert threshold")

    return reasons
