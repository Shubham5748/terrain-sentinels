"""
MQTT integration (section 13).

Uses paho-mqtt's callback API wrapped for use inside an asyncio app. The
backend subscribes to terrain/sensors/# and, on each message, feeds it into
the ingestion pipeline (MQTT -> Backend -> DB -> Risk Engine -> WebSocket).
"""
import asyncio
import json
import logging
from typing import Callable, Awaitable

import paho.mqtt.client as mqtt

from app.config import settings

logger = logging.getLogger("terrain.mqtt")


class MQTTManager:
    def __init__(self):
        self._client: mqtt.Client | None = None
        self._loop: asyncio.AbstractEventLoop | None = None
        self._on_sensor_message: Callable[[str, dict], Awaitable[None]] | None = None
        self.connected: bool = False

    def set_message_handler(self, handler: Callable[[str, dict], Awaitable[None]]):
        self._on_sensor_message = handler

    def connect(self):
        self._loop = asyncio.get_event_loop()
        self._client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2, client_id=settings.MQTT_CLIENT_ID
        )
        self._client.on_connect = self._handle_connect
        self._client.on_disconnect = self._handle_disconnect
        self._client.on_message = self._handle_message

        try:
            self._client.connect(
                settings.MQTT_HOST, settings.MQTT_PORT, settings.MQTT_KEEPALIVE
            )
            self._client.loop_start()
        except Exception as exc:
            logger.error("MQTT connection failed: %s", exc)
            self.connected = False

    def _handle_connect(self, client, userdata, flags, reason_code, properties=None):
        if reason_code == 0:
            self.connected = True
            client.subscribe(settings.MQTT_TOPIC_SENSORS_WILDCARD)
            client.subscribe(settings.MQTT_TOPIC_ALERTS)
            logger.info("MQTT connected and subscribed")
        else:
            self.connected = False
            logger.error("MQTT connect failed: %s", reason_code)

    def _handle_disconnect(self, client, userdata, flags, reason_code=None, properties=None):
        self.connected = False
        logger.warning("MQTT disconnected: %s", reason_code)

    def _handle_message(self, client, userdata, msg: mqtt.MQTTMessage):
        if self._on_sensor_message is None or self._loop is None:
            return
        try:
            payload = json.loads(msg.payload.decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError):
            logger.warning("Dropped malformed MQTT payload on %s", msg.topic)
            return

        asyncio.run_coroutine_threadsafe(
            self._on_sensor_message(msg.topic, payload), self._loop
        )

    def publish(self, topic: str, payload: dict):
        if self._client is None:
            return
        self._client.publish(topic, json.dumps(payload))

    def disconnect(self):
        if self._client:
            self._client.loop_stop()
            self._client.disconnect()


mqtt_manager = MQTTManager()
