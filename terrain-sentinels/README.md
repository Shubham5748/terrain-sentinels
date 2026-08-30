# Terrain Sentinels

Hyperlocal disaster intelligence & early warning platform for hilly Indian
states — landslide and flash-flood risk, rendered as a live command-center
UI, driven end-to-end by a real MQTT → FastAPI → PostgreSQL → WebSocket
pipeline.

> "Detect danger. Gain time. Save lives."

---

## Quick start

Requires Docker and Docker Compose.

```bash
git clone <this repo>
cd terrain-sentinels
docker compose up --build
```

Then open:

- **Frontend (Command Center):** http://localhost:5173
- **Backend API docs:** http://localhost:8000/docs
- **Backend health check:** http://localhost:8000/health

First boot seeds the database automatically (20 villages, 20 sensors, 5
shelters, roads, H3 cells, 5 historical incidents) — no manual migration
step needed for the demo. The `simulator` container starts publishing
ambient sensor noise over MQTT immediately, so the map and Sensors page
show live activity right away.

### Running the demo flow

1. Open the Command Center (http://localhost:5173/command-center).
2. Click **RUN DISASTER SIMULATION** in the Simulation Controls panel.
3. Watch rainfall, soil moisture, and ground tilt escalate over ~20
   seconds — the risk score, H3 cell colors, and event timeline update
   live over the WebSocket.
4. When the zone crosses HIGH/CRITICAL, an alert is generated, "Why this
   alert?" populates with the actual triggering values, an estimated
   action window appears, and an evacuation recommendation (shelter +
   route, avoiding the blocked road) is computed automatically.
5. Visit `/historical` afterward to replay a past (demonstration) incident
   on the same timeline scrubber.

You can also drive individual sensor channels by hand with the sliders, or
use the preset buttons (NORMAL / HEAVY RAIN / FLOOD ESCALATION / LANDSLIDE
PRECURSOR / RESET) — every control publishes a real MQTT message on the
same topics real hardware would use; nothing is faked in the frontend.

---

## Architecture

```
Sensor Simulator ──┐
                    ├─► MQTT (Mosquitto) ─► FastAPI backend ─► PostgreSQL/PostGIS
Frontend sliders ───┘                            │
                                                   ├─► Risk Engine (rule-based)
                                                   ├─► Event Correlation
                                                   └─► WebSocket ─► React frontend
```

- **Frontend:** React + TypeScript + Tailwind + Framer Motion + Recharts +
  Leaflet (see note below on the map library) + `react-router-dom`.
- **Backend:** FastAPI, async SQLAlchemy, Pydantic, `paho-mqtt`, native
  WebSockets, `h3-js`/`h3` for the hex grid.
- **Database:** PostgreSQL with PostGIS extension enabled (via the
  `postgis/postgis` image).
- **Messaging:** Eclipse Mosquitto.
- **Routing:** a small local Dijkstra implementation over a graph built
  from the `roads` table — no external routing API, per spec.

### Map library note

The spec's primary choice was CesiumJS with MapLibre/Leaflet as a fallback
"if Cesium introduces excessive implementation problems." Cesium requires
a large asset pipeline (static asset copying, an ion access token, WebGL
terrain tiles) that adds substantial setup fragility for a hackathon judge
running `docker compose up` for the first time. This build uses **Leaflet**
with a dark CARTO basemap and H3 polygon overlays instead, which is
explicitly the spec's own fallback path. If you want to swap in Cesium
later, the map is isolated behind `src/map/CommandMap.tsx`, so it's a
contained change.

### Risk engine

Fully rule-based (no ML), configured in one place:
`backend/app/config.py` → `RISK_WEIGHTS` and the various threshold
constants. See `backend/app/risk/engine.py`, `events.py`, and
`explain.py` for scoring, complex-event correlation (landslide / flash
flood precursors), and the "Why this alert?" explanation generator
(built from actual computed values every time, never hard-coded).

### What's simulated vs. real

- The MQTT broker, FastAPI backend, PostgreSQL database, WebSocket
  connections, risk engine, event correlation, and routing engine are all
  **real, running services** — not mocked.
- Sensor *hardware* is simulated (there's no physical rain gauge), by
  design, via `simulator/simulate.py` (ambient background data) and the
  frontend's Simulation Controls panel (manual/preset escalation) — both
  publish onto the same MQTT topics real nodes would use, so the backend
  cannot tell the difference.
- Historical incident data (`/historical`) is clearly labeled
  demonstration data, not real disaster records, per the spec's
  instruction.

---

## Project structure

```
/frontend        React + TS + Tailwind command-center UI
/backend         FastAPI app (risk engine, MQTT, WebSocket, REST API)
/simulator       Standalone ambient sensor data publisher
/docker          Mosquitto config
docker-compose.yml
```

See `/backend/app` for the internal package layout (`api`, `models`,
`schemas`, `services`, `risk`, `mqtt`, `websocket`, `geospatial`,
`routing`) and `/frontend/src` for `components`, `pages`, `map`,
`services`, `hooks`, `types`.

---

## Running components individually (without Docker)

**Backend:**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# requires a running Postgres (with PostGIS) and Mosquitto reachable at
# the hosts/ports in app/config.py or a .env file (see .env.example)
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open the exact `Local:` URL printed by Vite (normally `http://localhost:5173/`).
Do **not** open `frontend/index.html` with VS Code Live Server or Live Preview; Vite must process the React/TypeScript source files first.

**Simulator:**
```bash
cd simulator
pip install -r requirements.txt
python simulate.py --host localhost --port 1883 --interval 5
```

---

## Known limitations (hackathon-scope honesty)

- CesiumJS 3D terrain was not implemented (see Map library note above).
- TimescaleDB hypertables are not enabled on the `sensor_readings` table;
  it's a plain PostgreSQL table, which is fine at demo data volumes.
- Alembic migrations are not set up — tables are created directly at
  startup (`init_db()`) for demo simplicity. For a real deployment, switch
  to versioned migrations.
- The mobile/tablet responsive layout is functional but the map is,
  intentionally, desktop-primary per the spec.
