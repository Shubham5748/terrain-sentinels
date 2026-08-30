"""
WebSocket broadcast manager (section 13, 20, 27).

Broadcasts typed events to all connected frontend clients:
- sensor_reading
- risk_update
- alert
- event_stream  (for the /live event feed)
- evacuation_recommendation
- system_status

Frontend components subscribe to specific event types so only the affected
UI updates re-render (section 27: no full-page refresh).
"""
import json
import logging
from fastapi import WebSocket

logger = logging.getLogger("terrain.ws")


class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info("WS client connected. Total: %d", len(self.active_connections))

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info("WS client disconnected. Total: %d", len(self.active_connections))

    async def broadcast(self, event_type: str, data: dict):
        message = json.dumps({"type": event_type, "data": data})
        stale = []
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception:
                stale.append(connection)
        for conn in stale:
            self.disconnect(conn)


ws_manager = ConnectionManager()
