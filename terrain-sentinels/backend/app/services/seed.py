"""
Seeds the database with initial demo data (section 30):
20 villages, 10 sensors (config extends to 20 for NODES ONLINE display),
5 shelters, 10 roads, H3 cells derived from village/sensor coordinates,
5 historical incidents.

All fictional but plausible coordinates centered on a hilly Uttarakhand-like
region (~30.1N, 78.4E, e.g. near Rishikesh/Tehri foothills).
"""
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Village, Sensor, Shelter, Road, Incident, H3CellState
from app.geospatial.h3_utils import latlng_to_cell

random.seed(42)

CENTER_LAT, CENTER_LNG = 30.15, 78.40

VILLAGE_NAMES = [
    "Ward 1 - Bhatwari", "Ward 2 - Dhungara", "Ward 3 - Silla", "Ward 4 - Kotdwar Rd",
    "Ward 5 - Narendranagar", "Ward 6 - Chamba", "Ward 7 - Devprayag", "Ward 8 - Gular Ghati",
    "Ward 9 - Kirtinagar", "Ward 10 - Byasi", "Ward 11 - Malethi", "Ward 12 - Ghansali",
    "Ward 13 - Tehri Old Town", "Ward 14 - Pratapnagar", "Ward 15 - Chinyalisaur",
    "Ward 16 - Uttarkashi Rd", "Ward 17 - Barkot", "Ward 18 - Naugaon", "Ward 19 - Purola",
    "Ward 20 - Mori",
]

SHELTER_NAMES = [
    "Government School #2", "Community Hall - Sector B", "Primary Health Centre Shelter",
    "Panchayat Bhawan", "District Relief Camp",
]


def _jitter(base: float, spread: float = 0.09) -> float:
    return base + random.uniform(-spread, spread)


async def seed_if_empty(db: AsyncSession):
    result = await db.execute(select(Village).limit(1))
    if result.scalar_one_or_none() is not None:
        return  # already seeded

    villages = []
    for i, name in enumerate(VILLAGE_NAMES, start=1):
        lat, lng = _jitter(CENTER_LAT), _jitter(CENTER_LNG)
        v = Village(
            id=i,
            name=name,
            population=random.randint(380, 2100),
            latitude=lat,
            longitude=lng,
            h3_cell=latlng_to_cell(lat, lng),
            risk_level="SAFE",
            risk_score=round(random.uniform(4, 22), 1),
        )
        villages.append(v)
    db.add_all(villages)

    # Two villages start WATCH, one starts HIGH (section 31 default state)
    villages[3].risk_level = "WATCH"
    villages[3].risk_score = 38.0
    villages[8].risk_level = "WATCH"
    villages[8].risk_score = 42.0
    villages[11].risk_level = "HIGH"
    villages[11].risk_score = 58.0

    sensor_types = ["rainfall", "soil_moisture", "water_level", "tilt"]
    sensors = []
    for i in range(1, 21):
        lat, lng = _jitter(CENTER_LAT), _jitter(CENTER_LNG)
        stype = sensor_types[i % len(sensor_types)]
        status = "online" if i <= 18 else "offline"  # 18/20 online per section 15
        sensors.append(
            Sensor(
                id=f"NODE-{i:02d}",
                name=f"NODE-{i:02d}",
                type=stype,
                latitude=lat,
                longitude=lng,
                h3_cell=latlng_to_cell(lat, lng),
                status=status,
                battery=random.randint(55, 100),
                last_seen=datetime.now(timezone.utc) - timedelta(minutes=random.randint(0, 4)),
            )
        )
    db.add_all(sensors)

    shelters = []
    for i, name in enumerate(SHELTER_NAMES, start=1):
        lat, lng = _jitter(CENTER_LAT, 0.12), _jitter(CENTER_LNG, 0.12)
        capacity = random.choice([900, 1200, 1500, 1800, 2200])
        shelters.append(
            Shelter(
                id=i,
                name=name,
                latitude=lat,
                longitude=lng,
                capacity=capacity,
                current_occupancy=random.randint(50, int(capacity * 0.3)),
            )
        )
    db.add_all(shelters)

    # Roads: connect each village to at least one shelter, plus a few
    # village-village links, forming a routable graph.
    roads = []
    road_id = 1
    for i, v in enumerate(villages):
        shelter_idx = i % len(shelters)
        roads.append(
            Road(
                id=road_id,
                name=f"Route A - {v.name.split(' - ')[-1]} to {shelters[shelter_idx].name}",
                start_node=f"village:{v.id}",
                end_node=f"shelter:{shelters[shelter_idx].id}",
                distance=round(random.uniform(3, 14), 1),
                risk_status="clear",
            )
        )
        road_id += 1
        # secondary alternate route to a different shelter
        alt_idx = (shelter_idx + 1) % len(shelters)
        roads.append(
            Road(
                id=road_id,
                name=f"Route B - {v.name.split(' - ')[-1]} to {shelters[alt_idx].name}",
                start_node=f"village:{v.id}",
                end_node=f"shelter:{alt_idx + 1}",
                distance=round(random.uniform(5, 18), 1),
                risk_status="clear",
            )
        )
        road_id += 1

    # Ward 12 (index 11) route becomes blocked in the seeded default state,
    # matching the section 18 example (ROUTE A BLOCKED, high landslide risk)
    for r in roads:
        if r.start_node == "village:12" and "Route A" in r.name:
            r.risk_status = "blocked"

    db.add_all(roads)

    # H3 cell states seeded per village/sensor cell, with varied terrain risk
    seen_cells = set()
    cell_states = []
    for v in villages:
        if v.h3_cell in seen_cells:
            continue
        seen_cells.add(v.h3_cell)
        cell_states.append(
            H3CellState(
                h3_cell=v.h3_cell,
                risk_score=v.risk_score,
                previous_risk_score=v.risk_score,
                risk_level=v.risk_level,
                risk_momentum=0.0,
                terrain_slope_risk=round(random.uniform(15, 70), 1),
                historical_risk=round(random.uniform(5, 40), 1),
            )
        )
    db.add_all(cell_states)

    # 5 historical incidents with a simple replay timeline (section 22)
    incidents = []
    for i in range(1, 6):
        base_time = datetime.now(timezone.utc) - timedelta(days=30 * i)
        timeline = []
        risk = random.randint(15, 30)
        for minute in range(0, 61, 5):
            risk = min(100, risk + random.randint(2, 9))
            timeline.append(
                {
                    "minute": minute,
                    "risk_score": risk,
                    "rainfall_mm_hr": round(10 + minute * random.uniform(0.6, 1.4), 1),
                    "soil_moisture_pct": round(40 + minute * random.uniform(0.4, 0.9), 1),
                    "tilt_deg": round(minute * random.uniform(0.02, 0.06), 2),
                }
            )
        itype = "LANDSLIDE_PRECURSOR" if i % 2 else "FLASH_FLOOD_PRECURSOR"
        incidents.append(
            Incident(
                id=i,
                type=itype,
                location=villages[i * 3 % len(villages)].name,
                timestamp=base_time,
                severity="CRITICAL",
                description=(
                    f"Demonstration data: simulated {itype.replace('_', ' ').lower()} "
                    f"event near {villages[i * 3 % len(villages)].name}."
                ),
                is_historical="true",
                replay_data={"timeline": timeline},
            )
        )
    db.add_all(incidents)

    await db.commit()
