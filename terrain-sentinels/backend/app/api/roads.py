from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Road
from app.schemas.schemas import RoadOut

router = APIRouter()


@router.get("", response_model=list[RoadOut])
async def list_roads(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Road))
    return result.scalars().all()
