from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Village
from app.schemas.schemas import VillageOut

router = APIRouter()


@router.get("", response_model=list[VillageOut])
async def list_villages(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Village))
    return result.scalars().all()


@router.get("/{village_id}", response_model=VillageOut)
async def get_village(village_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Village).where(Village.id == village_id))
    village = result.scalar_one_or_none()
    if village is None:
        raise HTTPException(status_code=404, detail="Village not found")
    return village
