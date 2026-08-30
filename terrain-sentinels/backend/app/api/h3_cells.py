from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import H3CellState
from app.schemas.schemas import H3CellStateOut
from app.geospatial.h3_utils import cell_to_boundary

router = APIRouter()


@router.get("", response_model=list[H3CellStateOut])
async def list_h3_cells(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(H3CellState))
    return result.scalars().all()


@router.get("/{cell_id}")
async def get_h3_cell_detail(cell_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(H3CellState).where(H3CellState.h3_cell == cell_id))
    cell = result.scalar_one_or_none()
    if cell is None:
        raise HTTPException(status_code=404, detail="H3 cell not found")
    return {
        "h3_cell": cell.h3_cell,
        "risk_score": cell.risk_score,
        "risk_level": cell.risk_level,
        "risk_momentum": cell.risk_momentum,
        "terrain_slope_risk": cell.terrain_slope_risk,
        "historical_risk": cell.historical_risk,
        "boundary": cell_to_boundary(cell_id),
        "updated_at": cell.updated_at.isoformat(),
    }
