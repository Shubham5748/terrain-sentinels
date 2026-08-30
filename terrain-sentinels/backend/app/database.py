from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

Base = declarative_base()


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session


async def init_db():
    """Create tables if they don't exist. Called at startup for demo simplicity
    (in production you would use Alembic migrations instead)."""
    from app import models  # noqa: F401  ensure models are registered on Base
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
