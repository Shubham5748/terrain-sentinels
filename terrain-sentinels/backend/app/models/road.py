from sqlalchemy import Column, Integer, String, Float
from app.database import Base


class Road(Base):
    __tablename__ = "roads"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    start_node = Column(String, nullable=False)  # node key, e.g. "village:3" or "shelter:1"
    end_node = Column(String, nullable=False)
    distance = Column(Float, nullable=False)  # km
    risk_status = Column(String, default="clear")  # clear | at_risk | blocked
