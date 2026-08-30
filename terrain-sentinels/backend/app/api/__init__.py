from fastapi import APIRouter

from app.api import villages, sensors, shelters, roads, alerts, incidents, h3_cells, evacuation, system, simulation

api_router = APIRouter()
api_router.include_router(villages.router, prefix="/villages", tags=["villages"])
api_router.include_router(sensors.router, prefix="/sensors", tags=["sensors"])
api_router.include_router(shelters.router, prefix="/shelters", tags=["shelters"])
api_router.include_router(roads.router, prefix="/roads", tags=["roads"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["alerts"])
api_router.include_router(incidents.router, prefix="/incidents", tags=["incidents"])
api_router.include_router(h3_cells.router, prefix="/h3-cells", tags=["h3-cells"])
api_router.include_router(evacuation.router, prefix="/evacuation", tags=["evacuation"])
api_router.include_router(system.router, prefix="/system", tags=["system"])
api_router.include_router(simulation.router, prefix="/simulation", tags=["simulation"])
