"""
Central configuration for Terrain Sentinels backend.

Risk engine weights live here in ONE place, per spec section 8:
"Make the weights configurable in one backend configuration file."
"""
from pydantic_settings import BaseSettings
from typing import Dict


class Settings(BaseSettings):
    # --- App ---
    APP_NAME: str = "Terrain Sentinels"
    ENV: str = "development"
    API_PREFIX: str = "/api"

    # --- Database ---
    DATABASE_URL: str = (
        "postgresql+asyncpg://terrain:terrain@postgres:5432/terrain_sentinels"
    )
    DATABASE_URL_SYNC: str = (
        "postgresql+psycopg2://terrain:terrain@postgres:5432/terrain_sentinels"
    )

    # --- MQTT ---
    MQTT_HOST: str = "mosquitto"
    MQTT_PORT: int = 1883
    MQTT_KEEPALIVE: int = 60
    MQTT_CLIENT_ID: str = "terrain-sentinels-backend"

    MQTT_TOPIC_RAINFALL: str = "terrain/sensors/rainfall"
    MQTT_TOPIC_SOIL: str = "terrain/sensors/soil"
    MQTT_TOPIC_WATER: str = "terrain/sensors/water"
    MQTT_TOPIC_TILT: str = "terrain/sensors/tilt"
    MQTT_TOPIC_ALERTS: str = "terrain/alerts"
    MQTT_TOPIC_SENSORS_WILDCARD: str = "terrain/sensors/#"

    # --- H3 ---
    H3_RESOLUTION: int = 8  # ~460m hex edge length; hyperlocal ward/village scale

    # --- Risk engine weights (must sum to 1.0) ---
    RISK_WEIGHTS: Dict[str, float] = {
        "rainfall": 0.25,
        "soil_moisture": 0.20,
        "water_level": 0.15,
        "ground_movement": 0.20,
        "terrain_slope": 0.10,
        "historical": 0.10,
    }

    # --- Risk classification thresholds ---
    RISK_THRESHOLD_SAFE: int = 30      # 0-29 SAFE
    RISK_THRESHOLD_WATCH: int = 50     # 30-49 WATCH
    RISK_THRESHOLD_HIGH: int = 75      # 50-74 HIGH, 75-100 CRITICAL

    # --- Sensor normalization ranges (raw unit -> 0-100 sub-score) ---
    RAINFALL_MAX_MM_HR: float = 100.0       # mm/hr considered "extreme"
    SOIL_MOISTURE_MAX_PCT: float = 100.0    # already a percentage
    WATER_LEVEL_MAX_M: float = 8.0          # meters above baseline considered "extreme"
    TILT_MAX_DEG: float = 10.0              # degrees of cumulative tilt considered "extreme"

    # --- Event correlation thresholds (section 11) ---
    LANDSLIDE_RAINFALL_MM_HR: float = 40.0
    LANDSLIDE_SOIL_MOISTURE_PCT: float = 75.0
    LANDSLIDE_TILT_RATE_DEG_PER_MIN: float = 0.15
    LANDSLIDE_WINDOW_MINUTES: int = 30

    FLASHFLOOD_RAINFALL_RATE_MM_HR_PER_MIN: float = 1.5
    FLASHFLOOD_WATER_RATE_M_PER_MIN: float = 0.05
    FLASHFLOOD_WINDOW_MINUTES: int = 20

    # --- Risk momentum / action window ---
    MOMENTUM_WINDOW_MINUTES: int = 30
    ACTION_WINDOW_CRITICAL_THRESHOLD: int = 75

    # --- Sensors expected online (for the System page NODES ONLINE counter) ---
    EXPECTED_SENSOR_COUNT: int = 20

    class Config:
        env_file = ".env"


settings = Settings()
