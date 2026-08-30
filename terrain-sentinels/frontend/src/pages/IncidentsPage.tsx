import { useEffect, useState } from 'react';
import { Panel } from '../components/Panel';
import { StatusBadge } from '../components/StatusBadge';
import { WhyThisAlert } from '../components/WhyThisAlert';
import { api } from '../services/api';
import { useWebSocketEvent } from '../hooks/useWebSocket';
import { formatEventType, timeAgo } from '../services/riskDisplay';
import type { Alert } from '../types';

export function IncidentsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selected, setSelected] = useState<Alert | null>(null);

  async function reload() {
    const data = await api.alerts.list();
    setAlerts(data);
    if (data.length > 0 && !selected) setSelected(data[0]);
  }

  useEffect(() => {
    reload().catch(() => {});
  }, []);

  useWebSocketEvent<Alert>('alert', (data) => {
    setAlerts((prev) => [data, ...prev]);
  });

  async function dismiss(id: number) {
    await api.alerts.dismiss(id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'dismissed' } : a)));
  }

  return (
    <div className="p-4 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-3 h-full min-h-0">
      <Panel title="Active Incidents">
        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto h-full">
          {alerts.length === 0 && <div className="text-sm text-slate-500">No incidents recorded yet.</div>}
          {alerts.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelected(a)}
              className={`text-left bg-base-800 border rounded-md p-3 hover:border-status-live/40 transition-colors ${
                selected?.id === a.id ? 'border-status-live/50' : 'border-base-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <StatusBadge level={a.severity} />
                <span className="text-[10px] text-slate-500">{timeAgo(a.created_at)}</span>
              </div>
              <div className="text-sm font-semibold text-slate-100">{formatEventType(a.alert_type)}</div>
              <div className="text-xs text-slate-400 mt-0.5">{a.village ?? 'Unassigned zone'}</div>
              <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500">
                <span>Risk {a.risk_score.toFixed(0)}/100</span>
                {a.action_window_minutes !== null && <span>{a.action_window_minutes} min window</span>}
                <span
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    a.status === 'active' ? 'bg-status-critical/15 text-status-critical' : 'bg-base-700 text-slate-500'
                  }`}
                >
                  {a.status.toUpperCase()}
                </span>
              </div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Incident Detail">
        {selected ? (
          <div className="p-4 flex flex-col gap-3 overflow-y-auto h-full">
            <div className="flex items-center justify-between">
              <StatusBadge level={selected.severity} pulse />
              <span className="text-[11px] text-slate-500">{new Date(selected.created_at).toLocaleString()}</span>
            </div>
            <div className="text-lg font-bold text-slate-100">{formatEventType(selected.alert_type)}</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Risk Score</div>
                <div className="text-2xl font-extrabold mono-nums">{selected.risk_score.toFixed(0)}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Action Window</div>
                <div className="text-2xl font-extrabold mono-nums">
                  {selected.action_window_minutes ?? '—'}
                  {selected.action_window_minutes !== null && <span className="text-sm text-slate-500"> min</span>}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Population</div>
                <div className="text-2xl font-extrabold mono-nums">{selected.population ?? '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Status</div>
                <div className="text-2xl font-extrabold">{selected.status.toUpperCase()}</div>
              </div>
            </div>
            <WhyThisAlert alert={selected} />
            {selected.status === 'active' && (
              <button
                onClick={() => dismiss(selected.id)}
                className="mt-auto text-xs font-semibold py-2 rounded bg-base-800 border border-base-700 text-slate-300 hover:bg-base-700"
              >
                Dismiss Incident
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 text-sm text-slate-500">Select an incident to view details.</div>
        )}
      </Panel>
    </div>
  );
}
