import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Polygon,
  CircleMarker,
  Popup,
  Polyline,
} from 'react-leaflet';
import { cellToBoundary } from 'h3-js';

import type {
  Village,
  Sensor,
  Shelter,
  H3CellState,
} from '../types';

import { riskColor } from '../services/riskDisplay';

interface Props {
  villages: Village[];
  sensors: Sensor[];
  shelters: Shelter[];
  cells: H3CellState[];

  selectedVillageId?: number | null;

  onSelectVillage?: (village: Village) => void;

  routePath?: [number, number][] | null;

  layers: {
    risk: boolean;
    sensors: boolean;
    shelters: boolean;
  };

  center?: [number, number];
}

const SENSOR_ICON_COLOR: Record<string, string> = {
  rainfall: '#38bdf8',
  soil_moisture: '#a3824f',
  water_level: '#0ea5e9',
  tilt: '#c084fc',
};

export function CommandMap({
  villages,
  sensors,
  shelters,
  cells,
  selectedVillageId,
  onSelectVillage,
  routePath,
  layers,
  center = [30.15, 78.4],
}: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  const cellPolygons = useMemo(() => {
    return cells
      .map((cell) => {
        try {
          const boundary = cellToBoundary(
            cell.h3_cell
          ) as [number, number][];

          return {
            cell,
            boundary,
          };
        } catch (error) {
          console.error('Invalid H3 cell:', cell.h3_cell);
          return null;
        }
      })
      .filter(Boolean);
  }, [cells]);

  if (!ready) {
    return (
      <div className="w-full h-full bg-[#0a0d10]" />
    );
  }

  return (
    <MapContainer
      center={center}
      zoom={11}
      className="w-full h-full command-map"
      zoomControl={true}
      attributionControl={true}
    >

      {/* FREE MAP — NO API KEY REQUIRED */}

      <TileLayer
  key="openstreetmap-free-v1"
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  maxZoom={19}
  subdomains={['a', 'b', 'c']}
  attribution="© OpenStreetMap contributors"
/>

      {/* RISK CELLS */}

      {layers.risk &&
        cellPolygons.map((item) => {
          if (!item) return null;

          return (
            <Polygon
              key={item.cell.h3_cell}
              positions={item.boundary}
              pathOptions={{
                color: riskColor[item.cell.risk_level],
                weight:
                  item.cell.risk_level === 'CRITICAL'
                    ? 2.5
                    : 1,

                fillColor:
                  riskColor[item.cell.risk_level],

                fillOpacity:
                  item.cell.risk_level === 'SAFE'
                    ? 0.05
                    : 0.2,
              }}
            />
          );
        })}

      {/* VILLAGES */}

      {villages.map((village) => (
        <CircleMarker
          key={village.id}
          center={[
            village.latitude,
            village.longitude,
          ]}

          radius={
            village.id === selectedVillageId
              ? 10
              : 7
          }

          pathOptions={{
            color:
              riskColor[village.risk_level],

            fillColor:
              riskColor[village.risk_level],

            fillOpacity: 0.9,

            weight:
              village.id === selectedVillageId
                ? 3
                : 1.5,
          }}

          eventHandlers={{
            click: () =>
              onSelectVillage?.(village),
          }}
        >
          <Popup>
            <div className="text-xs">

              <div className="font-bold mb-1">
                {village.name}
              </div>

              <div>
                Population:{' '}
                {village.population.toLocaleString()}
              </div>

              <div>
                Risk:{' '}
                {village.risk_score.toFixed(0)}
                /100
              </div>

              <div>
                Level:{' '}
                {village.risk_level}
              </div>

            </div>
          </Popup>
        </CircleMarker>
      ))}

      {/* SENSORS */}

      {layers.sensors &&
        sensors.map((sensor) => {

          const sensorColor =
            sensor.status === 'online'
              ? SENSOR_ICON_COLOR[sensor.type] ||
                '#38bdf8'
              : '#475569';

          return (
            <CircleMarker
              key={sensor.id}

              center={[
                sensor.latitude,
                sensor.longitude,
              ]}

              radius={4}

              pathOptions={{
                color: sensorColor,
                fillColor: sensorColor,
                fillOpacity: 0.9,
                weight: 1,
              }}
            >
              <Popup>

                <div className="text-xs">

                  <div className="font-bold">
                    Sensor {sensor.id}
                  </div>

                  <div>
                    {sensor.type.replace(
                      '_',
                      ' '
                    )}
                  </div>

                  <div>
                    Status: {sensor.status}
                  </div>

                </div>

              </Popup>

            </CircleMarker>
          );
        })}

      {/* SHELTERS */}

      {layers.shelters &&
        shelters.map((shelter) => (
          <CircleMarker
            key={shelter.id}

            center={[
              shelter.latitude,
              shelter.longitude,
            ]}

            radius={8}

            pathOptions={{
              color: '#22c55e',
              fillColor: '#07110b',
              fillOpacity: 1,
              weight: 2,
            }}
          >
            <Popup>

              <div className="text-xs">

                <div className="font-bold mb-1">
                  {shelter.name}
                </div>

                <div>
                  Occupancy:{' '}
                  {shelter.current_occupancy}/
                  {shelter.capacity}
                </div>

              </div>

            </Popup>

          </CircleMarker>
        ))}

      {/* EVACUATION ROUTE */}

      {routePath &&
        routePath.length > 1 && (
          <Polyline
            positions={routePath}

            pathOptions={{
              color: '#06b6d4',
              weight: 4,
              opacity: 0.9,
              dashArray: '8 8',
            }}
          />
        )}

    </MapContainer>
  );
}