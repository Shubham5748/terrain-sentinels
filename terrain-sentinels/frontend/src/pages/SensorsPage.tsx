import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Battery, Wifi, WifiOff } from 'lucide-react';
import clsx from 'clsx';
import { Panel } from '../components/Panel';
import { api } from '../services/api';
import { useWebSocketEvent } from '../hooks/useWebSocket';
import { timeAgo } from '../services/riskDisplay';
import type { Sensor, SensorReading } from '../types';

export function SensorsPage() {
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [selected, setSelected] = useState<Sensor | null>(null);
  const [history, setHistory] = useState<SensorReading[]>([]);

  useEffect(() => {
    api.sensors.list().then((data) => {
      setSensors(data);
      if (data.length > 0) setSelected(data[0]);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    api.sensors
      .history(selected.id, 6)
      .then(setHistory)
      .catch(() => setHistory([]));
  }, [selected?.id]);

  useWebSocketEvent<{ sensor_id: string; type: string; value: number; unit: string; timestamp: string }>(
    'sensor_reading',
    (data) => {
      setSensors((prev) =>
        prev.map((s) =>
          s.id === data.sensor_id
            ? {
                ...s,
                last_value: data.value,
                last_unit: data.unit,
                trend: s.last_value !== undefined ? (data.value > s.last_value ? 'up' : data.value < s.last_value ? 'down' : 'flat') : 'flat',
              }
            : s
        )
      );
      if (selected && data.sensor_id === selected.id) {
        setHistory((prev) => [...prev, { timestamp: data.timestamp, value: data.value, unit: data.unit }].slice(-100));
      }
    }
  );

  const chartData = history.map((h) => ({
    time: new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    value: h.value,
  }));

  return (
    <div className="p-4 grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-3 h-full min-h-0">
      <Panel title="Sensor Network">
        <div className="overflow-y-auto h-full">
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-base-850 border-b border-base-700 text-slate-500 text-[10px] uppercase tracking-wide">
              <tr>
                <th className="text-left px-3 py-2">Sensor</th>
                <th className="text-left px-3 py-2">Type</th>
                <th className="text-left px-3 py-2">Value</th>
                <th className="text-left px-3 py-2">Trend</th>
                <th className="text-left px-3 py-2">Battery</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {sensors.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setSelected(s)}
                  className={clsx(
                    'border-b border-base-800 cursor-pointer hover:bg-base-800/60',
                    selected?.id === s.id && 'bg-base-800'
                  )}
                >
                  <td className="px-3 py-2 font-semibold text-slate-200 mono-nums">{s.id}</td>
                  <td className="px-3 py-2 text-slate-400">{s.type.replace('_', ' ')}</td>
                  <td className="px-3 py-2 mono-nums text-slate-200">
                    {s.last_value !== undefined ? `${s.last_value}${s.last_unit}` : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {s.trend === 'up' && <span className="text-status-critical">▲</span>}
                    {s.trend === 'down' && <span className="text-status-safe">▼</span>}
                    {(!s.trend || s.trend === 'flat') && <span className="text-slate-600">—</span>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1 text-slate-400">
                      <Battery className="w-3 h-3" /> {s.battery}%
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div
                      className={clsx(
                        'flex items-center gap-1 text-[11px] font-semibold',
                        s.status === 'online' ? 'text-status-safe' : 'text-status-critical'
                      )}
                    >
                      {s.status === 'online' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                      {s.status.toUpperCase()}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-slate-500">{timeAgo(s.last_seen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={selected ? `${selected.id} — History` : 'Sensor History'}>
        <div className="p-4 h-full">
          {selected ? (
            <div className="h-full flex flex-col">
              <div className="mb-3 text-xs text-slate-400">
                {selected.type.replace('_', ' ')} · {selected.h3_cell}
              </div>
              <div className="flex-1 min-h-[240px]">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e262d" />
                      <XAxis dataKey="time" stroke="#475569" fontSize={10} />
                      <YAxis stroke="#475569" fontSize={10} />
                      <Tooltip
                        contentStyle={{ background: '#12171c', border: '1px solid #1e262d', fontSize: 11 }}
                      />
                      <Line type="monotone" dataKey="value" stroke="#06b6d4" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-slate-500">No readings yet for this sensor.</div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Select a sensor.</div>
          )}
        </div>
      </Panel>
    </div>
  );
}
