import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Panel } from '../components/Panel';
import { api } from '../services/api';
import type { SystemStatus } from '../types';

function fmtUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}h ${m}m ${s}s`;
}

export function SystemPage() {
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    const load = () => api.system.status().then(setStatus).catch(() => setStatus(null));
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  const rows = status
    ? [
        { label: 'MQTT', status: status.mqtt.status },
        { label: 'PostgreSQL', status: status.database.status },
        { label: 'PostGIS', status: status.postgis.status },
        { label: 'WebSocket', status: status.websocket.status },
        { label: 'Backend', status: status.backend.status },
      ]
    : [];

  return (
    <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
      <Panel title="Architecture Status">
        <div className="p-4 space-y-2">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between bg-base-800 border border-base-700 rounded p-3">
              <span className="text-sm text-slate-300">{r.label}</span>
              <span
                className={clsx(
                  'text-[11px] font-bold px-2 py-0.5 rounded tracking-wide',
                  r.status === 'CONNECTED' || r.status === 'HEALTHY'
                    ? 'bg-status-safe/15 text-status-safe'
                    : 'bg-status-critical/15 text-status-critical'
                )}
              >
                {r.status}
              </span>
            </div>
          ))}
          {!status && <div className="text-sm text-status-critical">Backend unavailable.</div>}
        </div>
      </Panel>

      <Panel title="Runtime">
        <div className="p-4 space-y-3">
          <div className="bg-base-800 border border-base-700 rounded p-3">
            <div className="text-[10px] text-slate-500 uppercase">Sensor Nodes</div>
            <div className="text-2xl font-extrabold mono-nums">
              {status ? `${status.sensor_nodes.online}/${status.sensor_nodes.total}` : '—'}
            </div>
          </div>
          <div className="bg-base-800 border border-base-700 rounded p-3">
            <div className="text-[10px] text-slate-500 uppercase">Uptime</div>
            <div className="text-2xl font-extrabold mono-nums">
              {status ? fmtUptime(status.uptime_seconds) : '—'}
            </div>
          </div>
          <div className="bg-base-800 border border-base-700 rounded p-3">
            <div className="text-[10px] text-slate-500 uppercase">Last Event</div>
            <div className="text-lg font-semibold mono-nums">
              {status?.last_event_at ? new Date(status.last_event_at).toLocaleString() : 'None yet'}
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}
