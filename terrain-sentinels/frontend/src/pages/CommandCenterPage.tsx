import { useEffect, useState, useCallback } from 'react';

import { Radio, Home, Layers } from 'lucide-react';
import clsx from 'clsx';

import { CommandMap } from '../map/CommandMap';
import { Panel } from '../components/Panel';
import { CurrentThreatPanel } from '../components/CurrentThreatPanel';
import { WhyThisAlert } from '../components/WhyThisAlert';
import { EvacuationPanel } from '../components/EvacuationPanel';
import { SensorConditionsPanel } from '../components/SensorConditionsPanel';
import { SimulationControls } from '../components/SimulationControls';
import { CriticalAlertBanner } from '../components/CriticalAlertBanner';
import { IncidentTimeline } from '../components/IncidentTimeline';

import { api } from '../services/api';
import { useWebSocketEvent } from '../hooks/useWebSocket';

import type {
  Village,
  Sensor,
  Shelter,
  Road,
  H3CellState,
  Alert,
  RiskBreakdown,
  EvacuationPlan,
  EventStreamEntry,
} from '../types';

export function CommandCenterPage() {
  const [villages, setVillages] = useState<Village[]>([]);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [roads, setRoads] = useState<Road[]>([]);
  const [cells, setCells] = useState<H3CellState[]>([]);

  const [selectedVillage, setSelectedVillage] =
    useState<Village | null>(null);

  const [activeAlert, setActiveAlert] =
    useState<Alert | null>(null);

  const [bannerAlert, setBannerAlert] =
    useState<Alert | null>(null);

  const [breakdown, setBreakdown] =
    useState<RiskBreakdown | null>(null);

  const [plan, setPlan] =
    useState<EvacuationPlan | null>(null);

  const [events, setEvents] =
    useState<EventStreamEntry[]>([]);

  const [routePath, setRoutePath] =
    useState<[number, number][] | null>(null);

  const [demoMode, setDemoMode] = useState(true);

  const [loadError, setLoadError] =
    useState<string | null>(null);

  const [layers, setLayers] = useState({
    risk: true,
    sensors: true,
    shelters: true,
  });

  /* ---------------------------------------------
     LOAD INITIAL DATA
  --------------------------------------------- */

  const loadAll = useCallback(async () => {
    try {
      const [v, s, sh, r, c, alerts] =
        await Promise.all([
          api.villages.list(),
          api.sensors.list(),
          api.shelters.list(),
          api.roads.list(),
          api.h3Cells.list(),
          api.alerts.list('active'),
        ]);

      setVillages(v);
      setSensors(s);
      setShelters(sh);
      setRoads(r);
      setCells(c);

      setLoadError(null);

      // Select highest-risk village by default
      const mostAtRisk = [...v].sort(
        (a, b) => b.risk_score - a.risk_score
      )[0];

      if (mostAtRisk) {
        setSelectedVillage(mostAtRisk);
      }

      if (alerts.length > 0) {
        setActiveAlert(alerts[0]);
      }
    } catch (error) {
      console.error('Failed to load data:', error);

      setLoadError(
        'Backend unavailable. Showing last known data.'
      );
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  /* ---------------------------------------------
     WEBSOCKET EVENTS
  --------------------------------------------- */

  useWebSocketEvent<{
    h3_cell: string;
    risk_score: number;
    risk_level: any;
    breakdown: RiskBreakdown;
  }>('risk_update', (data) => {
    setCells((prev) =>
      prev.map((cell) =>
        cell.h3_cell === data.h3_cell
          ? {
              ...cell,
              risk_score: data.risk_score,
              risk_level: data.risk_level,
            }
          : cell
      )
    );

    setSelectedVillage((prev) => {
      if (!prev) return prev;

      if (prev.h3_cell !== data.h3_cell) {
        return prev;
      }

      return {
        ...prev,
        risk_score: data.risk_score,
        risk_level: data.risk_level,
      };
    });

    setBreakdown(data.breakdown);
  });

  useWebSocketEvent<{
    h3_cell: string;
    villages: {
      id: number;
      name: string;
      risk_score: number;
      risk_level: any;
    }[];
  }>('village_update', (data) => {
    setVillages((prev) =>
      prev.map((village) => {
        const update = data.villages.find(
          (item) => item.id === village.id
        );

        if (!update) {
          return village;
        }

        return {
          ...village,
          risk_score: update.risk_score,
          risk_level: update.risk_level,
        };
      })
    );
  });

  useWebSocketEvent<Alert>('alert', (data) => {
    setActiveAlert(data);

    if (data.severity === 'CRITICAL') {
      setBannerAlert(data);
    }

    if (data.village_id) {
      api.evacuation
        .plan(data.village_id)
        .then((response) => {
          setPlan(response);
        })
        .catch((error) => {
          console.error(
            'Failed to load evacuation plan:',
            error
          );
        });
    }
  });

  useWebSocketEvent<EventStreamEntry>(
    'event_stream',
    (data) => {
      setEvents((prev) =>
        [data, ...prev].slice(0, 40)
      );
    }
  );

  useWebSocketEvent<{
    village_id: number;
    route?: {
      path: string[];
    };
  }>('evacuation_recommendation', (data) => {
    if (!data.route?.path) {
      return;
    }

    const coordinates: [number, number][] =
      data.route.path
        .map((node) => {
          const [kind, id] = node.split(':');

          if (kind === 'village') {
            const village = villages.find(
              (item) => item.id === Number(id)
            );

            return village
              ? ([
                  village.latitude,
                  village.longitude,
                ] as [number, number])
              : null;
          }

          if (kind === 'shelter') {
            const shelter = shelters.find(
              (item) => item.id === Number(id)
            );

            return shelter
              ? ([
                  shelter.latitude,
                  shelter.longitude,
                ] as [number, number])
              : null;
          }

          return null;
        })
        .filter(
          (
            coordinate
          ): coordinate is [number, number] =>
            coordinate !== null
        );

    setRoutePath(coordinates);
  });

  /* ---------------------------------------------
     LOAD EVACUATION PLAN
  --------------------------------------------- */

  async function loadPlanForVillage(village: Village) {
    setSelectedVillage(village);

    try {
      const evacuationPlan =
        await api.evacuation.plan(village.id);

      setPlan(evacuationPlan);

      if (!evacuationPlan.route?.path) {
        setRoutePath(null);
        return;
      }

      const coordinates: [number, number][] =
        evacuationPlan.route.path
          .map((node) => {
            const [kind, id] = node.split(':');

            if (kind === 'village') {
              const foundVillage = villages.find(
                (item) =>
                  item.id === Number(id)
              );

              return foundVillage
                ? ([
                    foundVillage.latitude,
                    foundVillage.longitude,
                  ] as [number, number])
                : null;
            }

            if (kind === 'shelter') {
              const shelter = shelters.find(
                (item) =>
                  item.id === Number(id)
              );

              return shelter
                ? ([
                    shelter.latitude,
                    shelter.longitude,
                  ] as [number, number])
                : null;
            }

            return null;
          })
          .filter(
            (
              coordinate
            ): coordinate is [number, number] =>
              coordinate !== null
          );

      setRoutePath(coordinates);
    } catch (error) {
      console.error(
        'Failed to load evacuation plan:',
        error
      );

      setPlan(null);
      setRoutePath(null);
    }
  }

  /* ---------------------------------------------
     PAGE UI
  --------------------------------------------- */

  return (
    <div className="w-full min-h-full">
      
      {/* DEMO MODE BANNER */}
      {demoMode && (
        <div className="bg-status-watch/10 border-b border-status-watch/30 px-5 py-1.5 text-center text-[11px] text-status-watch font-medium tracking-wide">
          DEMO MODE — Simulation data. Not an operational government warning.

          <button
            className="ml-3 underline text-status-watch/70 hover:text-status-watch"
            onClick={() => setDemoMode(false)}
          >
            Hide
          </button>
        </div>
      )}

      {/* ERROR MESSAGE */}
      {loadError && (
        <div className="bg-status-critical/10 border-b border-status-critical/30 px-5 py-1.5 text-center text-[11px] text-status-critical font-medium">
          {loadError}
        </div>
      )}

      {/* CRITICAL ALERT */}
      <CriticalAlertBanner
        alert={bannerAlert}
        onDismiss={() => setBannerAlert(null)}
        onViewPlan={() => setBannerAlert(null)}
      />

      {/* MAIN LAYOUT */}
      <div className="w-full grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-3 p-3 items-start">

        {/* ================= LEFT SIDE ================= */}
        <div className="min-w-0 flex flex-col gap-3">

          {/* LIVE MAP */}
          <Panel
            className="w-full h-[520px]"
            title="Live Map"
            right={
              <div className="flex items-center gap-1">
                {(
                  [
                    {
                      key: 'risk',
                      icon: Layers,
                      label: 'Risk',
                    },
                    {
                      key: 'sensors',
                      icon: Radio,
                      label: 'Sensors',
                    },
                    {
                      key: 'shelters',
                      icon: Home,
                      label: 'Shelters',
                    },
                  ] as const
                ).map(
                  ({
                    key,
                    icon: Icon,
                    label,
                  }) => (
                    <button
                      key={key}
                      onClick={() =>
                        setLayers((prev) => ({
                          ...prev,
                          [key]: !prev[key],
                        }))
                      }
                      className={clsx(
                        'flex items-center gap-1 text-[10px] px-2 py-1 rounded border font-semibold tracking-wide transition-colors',

                        layers[key]
                          ? 'bg-status-live/10 border-status-live/40 text-status-live'
                          : 'bg-base-800 border-base-700 text-slate-500'
                      )}
                    >
                      <Icon className="w-3 h-3" />

                      {label}
                    </button>
                  )
                )}
              </div>
            }
          >
            <div className="w-full h-[470px] min-h-[470px]">
              <CommandMap
                villages={villages}
                sensors={sensors}
                shelters={shelters}
                cells={cells}
                selectedVillageId={
                  selectedVillage?.id
                }
                onSelectVillage={
                  loadPlanForVillage
                }
                routePath={routePath}
                layers={layers}
              />
            </div>
          </Panel>

          {/* INCIDENT TIMELINE */}
          <div className="w-full min-h-[220px]">
            <IncidentTimeline events={events} />
          </div>

        </div>

        {/* ================= RIGHT SIDE ================= */}
        <aside className="w-full xl:w-[360px] flex flex-col gap-3">

          <CurrentThreatPanel
            village={selectedVillage}
            alert={activeAlert}
          />

          {activeAlert && (
            <WhyThisAlert
              alert={activeAlert}
            />
          )}

          <EvacuationPanel
            plan={plan}
            roads={roads}
          />

          <SensorConditionsPanel
            breakdown={breakdown}
          />

          <SimulationControls />

        </aside>

      </div>
    </div>
  );
}