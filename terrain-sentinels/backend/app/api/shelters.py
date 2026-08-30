from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Shelter
from app.schemas.schemas import ShelterOut

router = APIRouter()


@router.get("", response_model=list[ShelterOut])
async def list_shelters(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Shelter))
    return result.scalars().all()
