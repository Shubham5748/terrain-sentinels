from sqlalchemy import Column, Integer, String, Float
from app.database import Base


class Village(Base):
    __tablename__ = "villages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    population = Column(Integer, nullable=False, default=0)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    h3_cell = Column(String, index=True, nullable=False)
    risk_level = Column(String, default="SAFE")  # SAFE, WATCH, HIGH, CRITICAL
    risk_score = Column(Float, default=0.0)
