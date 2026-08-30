import { useEffect, useState } from 'react';
import { Panel } from '../components/Panel';
import { useWebSocketEvent, useWebSocketConnection } from '../hooks/useWebSocket';
import { api } from '../services/api';
import type { EventStreamEntry, Sensor, RiskBreakdown } from '../types';
import clsx from 'clsx';

export function LiveMonitoringPage() {
  const wsConnected = useWebSocketConnection();
  const [events, setEvents] = useState<EventStreamEntry[]>([]);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [latestByType, setLatestByType] = useState<Record<string, { value: number; unit: string }>>({});
  const [latency, setLatency] = useState<number | null>(null);
  const [lastPing, setLastPing] = useState(Date.now());

  useEffect(() => {
    api.sensors.list().then(setSensors).catch(() => {});
  }, []);

  useWebSocketEvent<EventStreamEntry>('event_stream', (data) => {
    const now = Date.now();
    setLatency(now - lastPing);
    setLastPing(now);
    setEvents((prev) => [data, ...prev].slice(0, 60));
  });

  useWebSocketEvent<{ type: string; value: number; unit: string; sensor_id: string }>(
    'sensor_reading',
    (data) => {
      setLatestByType((prev) => ({ ...prev, [data.type]: { value: data.value, unit: data.unit } }));
      setSensors((prev) =>
        prev.map((s) => (s.id === data.sensor_id ? { ...s, last_value: data.value, last_unit: data.unit } : s))
      );
    }
  );

  const channels = [
    { key: 'rainfall', label: 'Rainfall' },
    { key: 'soil_moisture', label: 'Soil Moisture' },
    { key: 'water_level', label: 'Water Level' },
    { key: 'tilt', label: 'Ground Tilt' },
  ];

  return (
    <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-3 h-full min-h-0">
      <Panel title="Sensor Streams" className="lg:col-span-1">
        <div className="p-3 space-y-2 overflow-y-auto h-full">
          {channels.map((c) => {
            const latest = latestByType[c.key];
            return (
              <div key={c.key} className="bg-base-800 border border-base-700 rounded p-2.5">
                <div className="text-[10px] text-slate-500 uppercase tracking-wide">{c.label}</div>
                <div className="text-xl font-extrabold mono-nums text-slate-100">
                  {latest ? `${latest.value}${latest.unit}` : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Live Event Feed" className="lg:col-span-1">
        <div className="p-2 overflow-y-auto h-full max-h-[70vh]">
          {events.length === 0 && <div className="text-xs text-slate-500 p-2">Waiting for events…</div>}
          {events.map((e, i) => (
            <div key={i} className="flex items-start gap-2 px-2 py-1.5 text-[11px] border-b border-base-800">
              <span className="mono-nums text-slate-600 shrink-0">{e.timestamp}</span>
              <span className="text-status-live font-semibold shrink-0">{e.source}</span>
              <span className="text-slate-400 shrink-0">{e.channel}</span>
              <span className="text-slate-300 truncate">{e.message}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="System Diagnostics" className="lg:col-span-1">
        <div className="p-3 space-y-3">
          <DiagnosticRow label="WebSocket Connection" ok={wsConnected} />
          <div className="bg-base-800 border border-base-700 rounded p-2.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-wide">Approx. Message Latency</div>
            <div className="text-xl font-extrabold mono-nums text-slate-100">
              {latency !== null ? `${latency}ms` : '—'}
            </div>
          </div>
          <div className="bg-base-800 border border-base-700 rounded p-2.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-wide">Sensor Nodes Reporting</div>
            <div className="text-xl font-extrabold mono-nums text-slate-100">
              {sensors.filter((s) => s.status === 'online').length}/{sensors.length}
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function DiagnosticRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between bg-base-800 border border-base-700 rounded p-2.5">
      <span className="text-xs text-slate-300">{label}</span>
      <span
        className={clsx(
          'text-[10px] font-bold px-2 py-0.5 rounded',
          ok ? 'bg-status-safe/15 text-status-safe' : 'bg-status-critical/15 text-status-critical'
        )}
      >
        {ok ? 'CONNECTED' : 'DISCONNECTED'}
      </span>
    </div>
  );
}
