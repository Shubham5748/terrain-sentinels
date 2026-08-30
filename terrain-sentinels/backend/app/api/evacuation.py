from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Village, Shelter, Road
from app.routing.graph_router import build_graph, find_nearest_available_shelter, shortest_route

router = APIRouter()


@router.get("/plan/{village_id}")
async def plan_evacuation(village_id: int, db: AsyncSession = Depends(get_db)):
    village_result = await db.execute(select(Village).where(Village.id == village_id))
    village = village_result.scalar_one_or_none()
    if village is None:
        raise HTTPException(status_code=404, detail="Village not found")

    roads_result = await db.execute(select(Road))
    roads = roads_result.scalars().all()
    shelters_result = await db.execute(select(Shelter))
    shelters = shelters_result.scalars().all()

    graph = build_graph(roads)
    village_node = f"village:{village.id}"

    result = find_nearest_available_shelter(graph, village_node, shelters, village.population)

    blocked_roads = [
        {"id": r.id, "name": r.name, "risk_status": r.risk_status}
        for r in roads
        if r.risk_status == "blocked" and r.start_node == village_node
    ]

    if result is None:
        return {
            "village": {"id": village.id, "name": village.name, "population": village.population},
            "status": "no_shelter_available",
            "blocked_roads": blocked_roads,
        }

    shelter, route = result
    return {
        "village": {"id": village.id, "name": village.name, "population": village.population},
        "status": "ok",
        "shelter": shelter,
        "route": {
            "path": route.path,
            "distance_km": route.total_distance_km,
            "time_minutes": route.total_time_minutes,
        },
        "blocked_roads": blocked_roads,
    }


@router.get("/route")
async def get_route(from_node: str, to_node: str, db: AsyncSession = Depends(get_db)):
    roads_result = await db.execute(select(Road))
    roads = roads_result.scalars().all()
    graph = build_graph(roads)
    route = shortest_route(graph, from_node, to_node)
    if route is None:
        raise HTTPException(status_code=404, detail="No route available (blocked or disconnected)")
    return {
        "path": route.path,
        "distance_km": route.total_distance_km,
        "time_minutes": route.total_time_minutes,
    }
