from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from datetime import datetime, timezone
from app.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    village_id = Column(Integer, ForeignKey("villages.id"), nullable=True)
    alert_type = Column(String, nullable=False)  # LANDSLIDE_PRECURSOR | FLASH_FLOOD_PRECURSOR | RISK_THRESHOLD
    severity = Column(String, nullable=False)  # WATCH | HIGH | CRITICAL
    risk_score = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    action_window_minutes = Column(Integer, nullable=True)
    status = Column(String, default="active")  # active | dismissed | resolved
    reasons = Column(JSON, default=list)  # list of strings powering "Why this alert?"
