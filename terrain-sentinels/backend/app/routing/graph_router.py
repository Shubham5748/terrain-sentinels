"""
Simple graph-based route engine (section 23).

Builds a graph from the `roads` table where nodes are "village:<id>" or
"shelter:<id>", edges are road distances, and edges marked `blocked` are
excluded. No external routing API — this is entirely local, per spec.
"""
import heapq
from dataclasses import dataclass


@dataclass
class RouteResult:
    path: list[str]
    total_distance_km: float
    total_time_minutes: float
    blocked_roads_skipped: list[str]


AVG_SPEED_KMH_CLEAR = 35.0
AVG_SPEED_KMH_AT_RISK = 15.0  # still passable but slower/riskier


def build_graph(roads: list) -> dict[str, list[tuple[str, float, float, str, str]]]:
    """
    roads: list of Road ORM objects (or dicts with start_node, end_node,
    distance, risk_status, name).
    Returns adjacency list: node -> [(neighbor, distance_km, time_minutes, risk_status, road_name)]
    """
    graph: dict[str, list[tuple[str, float, float, str, str]]] = {}

    def add_edge(a, b, dist, risk_status, name):
        speed = AVG_SPEED_KMH_AT_RISK if risk_status == "at_risk" else AVG_SPEED_KMH_CLEAR
        time_min = (dist / speed) * 60
        graph.setdefault(a, []).append((b, dist, time_min, risk_status, name))
        graph.setdefault(b, []).append((a, dist, time_min, risk_status, name))

    for r in roads:
        start = r.start_node if hasattr(r, "start_node") else r["start_node"]
        end = r.end_node if hasattr(r, "end_node") else r["end_node"]
        dist = r.distance if hasattr(r, "distance") else r["distance"]
        risk = r.risk_status if hasattr(r, "risk_status") else r["risk_status"]
        name = r.name if hasattr(r, "name") else r["name"]
        if risk == "blocked":
            continue  # excluded entirely from the routable graph
        add_edge(start, end, dist, risk, name)

    return graph


def shortest_route(
    graph: dict, start_node: str, end_node: str
) -> RouteResult | None:
    """Dijkstra shortest path by travel time (minutes), avoiding blocked roads
    (already excluded from the graph)."""
    if start_node not in graph or end_node not in graph:
        return None

    dist_time: dict[str, float] = {start_node: 0.0}
    dist_km: dict[str, float] = {start_node: 0.0}
    prev: dict[str, str] = {}
    visited: set[str] = set()
    pq: list[tuple[float, str]] = [(0.0, start_node)]

    while pq:
        current_time, node = heapq.heappop(pq)
        if node in visited:
            continue
        visited.add(node)
        if node == end_node:
            break

        for neighbor, dist_km_edge, time_min_edge, risk_status, name in graph.get(node, []):
            new_time = current_time + time_min_edge
            if neighbor not in dist_time or new_time < dist_time[neighbor]:
                dist_time[neighbor] = new_time
                dist_km[neighbor] = dist_km.get(node, 0.0) + dist_km_edge
                prev[neighbor] = node
                heapq.heappush(pq, (new_time, neighbor))

    if end_node not in dist_time:
        return None

    path = [end_node]
    while path[-1] != start_node:
        path.append(prev[path[-1]])
    path.reverse()

    return RouteResult(
        path=path,
        total_distance_km=round(dist_km[end_node], 1),
        total_time_minutes=round(dist_time[end_node]),
        blocked_roads_skipped=[],
    )


def find_nearest_available_shelter(
    graph: dict,
    village_node: str,
    shelters: list,  # ORM objects or dicts with id, name, capacity, current_occupancy
    required_capacity: int,
) -> tuple[dict, RouteResult] | None:
    """
    Finds the nearest shelter (by route time) that has enough remaining
    capacity for the evacuating population. Never recommends a shelter whose
    capacity would be exceeded (section 23).
    """
    candidates = []
    for s in shelters:
        capacity = s.capacity if hasattr(s, "capacity") else s["capacity"]
        occupancy = (
            s.current_occupancy if hasattr(s, "current_occupancy") else s["current_occupancy"]
        )
        remaining = capacity - occupancy
        if remaining < required_capacity:
            continue  # would exceed capacity - skip
        shelter_id = s.id if hasattr(s, "id") else s["id"]
        route = shortest_route(graph, village_node, f"shelter:{shelter_id}")
        if route is None:
            continue
        candidates.append((s, route))

    if not candidates:
        return None

    candidates.sort(key=lambda pair: pair[1].total_time_minutes)
    best = candidates[0]
    shelter_obj, route = best
    shelter_dict = {
        "id": shelter_obj.id if hasattr(shelter_obj, "id") else shelter_obj["id"],
        "name": shelter_obj.name if hasattr(shelter_obj, "name") else shelter_obj["name"],
        "capacity": shelter_obj.capacity if hasattr(shelter_obj, "capacity") else shelter_obj["capacity"],
        "current_occupancy": (
            shelter_obj.current_occupancy
            if hasattr(shelter_obj, "current_occupancy")
            else shelter_obj["current_occupancy"]
        ),
    }
    return shelter_dict, route
