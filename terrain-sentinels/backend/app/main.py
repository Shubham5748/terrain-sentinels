import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db, AsyncSessionLocal
from app.services.seed import seed_if_empty
from app.mqtt.client import mqtt_manager
from app.services.ingestion import handle_incoming_reading
from app.api import api_router
from app.api.ws import router as ws_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("terrain.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Terrain Sentinels backend...")
    await init_db()
    async with AsyncSessionLocal() as db:
        await seed_if_empty(db)
    logger.info("Database ready and seeded.")

    mqtt_manager.set_message_handler(handle_incoming_reading)
    mqtt_manager.connect()
    logger.info("MQTT manager started.")

    yield

    mqtt_manager.disconnect()
    logger.info("Shutting down Terrain Sentinels backend.")


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # demo/hackathon setting; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_PREFIX)
app.include_router(ws_router)


@app.get("/health")
async def health():
    return {"status": "ok", "app": settings.APP_NAME}
