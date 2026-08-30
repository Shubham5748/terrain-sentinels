import { useEffect, useState } from 'react';
import { Panel } from '../components/Panel';
import { StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import { formatEventType } from '../services/riskDisplay';
import { riskLevelFromScore } from '../services/riskDisplay';
import type { Incident, ReplayFrame } from '../types';

export function HistoricalPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [minuteIndex, setMinuteIndex] = useState(0);

  useEffect(() => {
    api.incidents.list(true).then((data) => {
      setIncidents(data);
      if (data.length > 0) setSelected(data[0]);
    });
  }, []);

  const timeline: ReplayFrame[] = selected?.replay_data?.timeline ?? [];
  const frame = timeline[minuteIndex] ?? null;

  return (
    <div className="p-4 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3 h-full min-h-0">
      <Panel title="Historical Incidents">
        <div className="p-2 overflow-y-auto h-full">
          <div className="text-[10px] text-status-watch bg-status-watch/10 border border-status-watch/30 rounded px-2 py-1.5 mb-2">
            Demonstration data — not real historical records.
          </div>
          {incidents.map((inc) => (
            <button
              key={inc.id}
              onClick={() => {
                setSelected(inc);
                setMinuteIndex(0);
              }}
              className={`w-full text-left p-2.5 rounded mb-1.5 border ${
                selected?.id === inc.id ? 'border-status-live/50 bg-base-800' : 'border-base-700 bg-base-800/50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <StatusBadge level={inc.severity} />
                <span className="text-[10px] text-slate-500">{new Date(inc.timestamp).toLocaleDateString()}</span>
              </div>
              <div className="text-xs font-semibold text-slate-200">{formatEventType(inc.type)}</div>
              <div className="text-[11px] text-slate-500">{inc.location}</div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Replay Incident">
        {selected ? (
          <div className="p-4 flex flex-col gap-4 h-full">
            <div>
              <div className="text-lg font-bold text-slate-100">{formatEventType(selected.type)}</div>
              <div className="text-sm text-slate-400">{selected.description}</div>
            </div>

            {frame && (
              <div className="grid grid-cols-4 gap-3">
                <MetricBox label="Risk Score" value={frame.risk_score} suffix="/100" />
                <MetricBox label="Rainfall" value={frame.rainfall_mm_hr} suffix=" mm/hr" />
                <MetricBox label="Soil Moisture" value={frame.soil_moisture_pct} suffix="%" />
                <MetricBox label="Ground Tilt" value={frame.tilt_deg} suffix="°" />
              </div>
            )}

            {frame && (
              <div className="flex justify-center">
                <StatusBadge level={riskLevelFromScore(frame.risk_score)} pulse />
              </div>
            )}

            <div className="mt-auto pt-4 border-t border-base-700">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                Replay — {frame ? `${frame.minute} min elapsed` : ''}
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(timeline.length - 1, 0)}
                value={minuteIndex}
                onChange={(e) => setMinuteIndex(parseInt(e.target.value))}
                className="w-full accent-status-live"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 mono-nums">
                <span>{timeline[0]?.minute ?? 0}:00</span>
                <span>{timeline[timeline.length - 1]?.minute ?? 60} min</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 text-sm text-slate-500">Select an incident to replay.</div>
        )}
      </Panel>
    </div>
  );
}

function MetricBox({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="bg-base-800 border border-base-700 rounded p-2.5">
      <div className="text-[10px] text-slate-500 uppercase tracking-wide">{label}</div>
      <div className="text-xl font-extrabold mono-nums text-slate-100">
        {value}
        <span className="text-xs text-slate-500">{suffix}</span>
      </div>
    </div>
  );
}
