"""H3 hexagonal grid helpers (section 7)."""
import h3
from app.config import settings


def latlng_to_cell(lat: float, lng: float, resolution: int | None = None) -> str:
    res = resolution if resolution is not None else settings.H3_RESOLUTION
    return h3.latlng_to_cell(lat, lng, res)


def cell_to_boundary(cell: str) -> list[list[float]]:
    """Returns [[lat, lng], ...] polygon boundary for map rendering."""
    boundary = h3.cell_to_boundary(cell)
    return [[lat, lng] for lat, lng in boundary]


def cell_to_latlng(cell: str) -> tuple[float, float]:
    return h3.cell_to_latlng(cell)


def grid_disk(cell: str, k: int = 1) -> list[str]:
    """Cell + its k-ring neighbors, useful for regional escalation checks."""
    return list(h3.grid_disk(cell, k))
