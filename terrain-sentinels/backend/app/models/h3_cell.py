from sqlalchemy import Column, String, Float, DateTime
from datetime import datetime, timezone
from app.database import Base


class H3CellState(Base):
    """Latest computed risk state for a single H3 cell. Updated by the risk engine
    every time a relevant sensor reading arrives."""
    __tablename__ = "h3_cell_states"

    h3_cell = Column(String, primary_key=True, index=True)
    risk_score = Column(Float, default=0.0)
    previous_risk_score = Column(Float, default=0.0)
    risk_level = Column(String, default="SAFE")
    risk_momentum = Column(Float, default=0.0)  # points change over MOMENTUM_WINDOW_MINUTES
    terrain_slope_risk = Column(Float, default=20.0)  # static terrain susceptibility 0-100
    historical_risk = Column(Float, default=10.0)  # static historical incident risk 0-100
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))