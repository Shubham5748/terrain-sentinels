from sqlalchemy import Column, Integer, String, DateTime, JSON
from datetime import datetime, timezone
from app.database import Base


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    type = Column(String, nullable=False)  # LANDSLIDE_PRECURSOR | FLASH_FLOOD_PRECURSOR | historical
    location = Column(String, nullable=False)  # h3 cell or village name
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    severity = Column(String, default="WATCH")
    description = Column(String, default="")
    is_historical = Column(String, default="false")  # "true"/"false" - simple flag for demo replay data
    replay_data = Column(JSON, nullable=True)  # timeline of sensor/risk values for historical replay
