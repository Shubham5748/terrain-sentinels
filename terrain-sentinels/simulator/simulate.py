"""
Terrain Sentinels sensor simulator (section 14).

Runs as an independent process publishing realistic ambient sensor noise
for all 20 seeded nodes over MQTT, so the map/system page shows "live"
activity even when nobody is touching the /command-center simulation
controls. The backend's /api/simulation endpoints (driven by the frontend
sliders/preset buttons) publish additional MQTT messages on top of this
ambient stream, using the SAME topics, so both paths flow through the
identical MQTT -> backend -> DB -> risk engine -> WebSocket pipeline.

Usage:
    python simulate.py --host localhost --port 1883 --interval 5
"""
import argparse
import json
import random
import time
from datetime import datetime, timezone

import paho.mqtt.client as mqtt

TOPICS = {
    "rainfall": "terrain/sensors/rainfall",
    "soil_moisture": "terrain/sensors/soil",
    "water_level": "terrain/sensors/water",
    "tilt": "terrain/sensors/tilt",
}

UNITS = {
    "rainfall": "mm/hr",
    "soil_moisture": "%",
    "water_level": "m",
    "tilt": "deg",
}

CENTER_LAT, CENTER_LNG = 30.15, 78.40

# 18 online nodes (2 seeded offline and intentionally never publish, matching
# the 18/20 NODES ONLINE default state from section 15).
NODE_TYPES = [
    "rainfall", "soil_moisture", "water_level", "tilt",
] * 5  # 20 nodes total, cycled

# baseline ambient values per type, with small random walk each tick
_state = {
    "rainfall": 4.0,
    "soil_moisture": 25.0,
    "water_level": 0.8,
    "tilt": 0.15,
}

BOUNDS = {
    "rainfall": (0, 100),
    "soil_moisture": (5, 100),
    "water_level": (0.1, 8.0),
    "tilt": (0.0, 10.0),
}

STEP = {
    "rainfall": 3.0,
    "soil_moisture": 1.5,
    "water_level": 0.15,
    "tilt": 0.05,
}


def _walk(sensor_type: str) -> float:
    lo, hi = BOUNDS[sensor_type]
    step = STEP[sensor_type]
    delta = random.uniform(-step, step)
    _state[sensor_type] = max(lo, min(hi, _state[sensor_type] + delta))
    return round(_state[sensor_type], 2)


def _jitter(base, spread=0.09):
    return base + random.uniform(-spread, spread)


def main():
    parser = argparse.ArgumentParser(description="Terrain Sentinels sensor simulator")
    parser.add_argument("--host", default="localhost")
    parser.add_argument("--port", type=int, default=1883)
    parser.add_argument("--interval", type=float, default=5.0, help="seconds between publish rounds")
    parser.add_argument("--online-nodes", type=int, default=18, help="how many of NODE-01..20 publish")
    args = parser.parse_args()

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="terrain-sentinels-simulator")
    client.connect(args.host, args.port, 60)
    client.loop_start()

    print(f"[simulator] connected to {args.host}:{args.port}, publishing every {args.interval}s")

    try:
        while True:
            for i in range(1, args.online_nodes + 1):
                node_id = f"NODE-{i:02d}"
                sensor_type = NODE_TYPES[(i - 1) % len(NODE_TYPES)]
                value = _walk(sensor_type)
                payload = {
                    "sensor_id": node_id,
                    "latitude": round(_jitter(CENTER_LAT), 5),
                    "longitude": round(_jitter(CENTER_LNG), 5),
                    "value": value,
                    "unit": UNITS[sensor_type],
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }
                topic = TOPICS[sensor_type]
                client.publish(topic, json.dumps(payload))
                print(f"[simulator] {node_id} -> {topic}: {value}{UNITS[sensor_type]}")
            time.sleep(args.interval)
    except KeyboardInterrupt:
        print("\n[simulator] stopping.")
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
