from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base


class Sensor(Base):
    __tablename__ = "sensors"

    id = Column(String, primary_key=True, index=True)  # e.g. "NODE-07"
    name = Column(String, nullable=False)
    type = Column(String, nullable=False)  # rainfall | soil_moisture | water_level | tilt
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    h3_cell = Column(String, index=True, nullable=False)
    status = Column(String, default="online")  # online | offline
    battery = Column(Integer, default=100)
    last_seen = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    readings = relationship(
        "SensorReading", back_populates="sensor", cascade="all, delete-orphan"
    )


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    sensor_id = Column(String, ForeignKey("sensors.id"), index=True, nullable=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    value = Column(Float, nullable=False)
    unit = Column(String, nullable=False)

    sensor = relationship("Sensor", back_populates="readings")
