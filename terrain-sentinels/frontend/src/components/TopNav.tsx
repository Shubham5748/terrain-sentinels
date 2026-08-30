import { NavLink } from 'react-router-dom';
import { Mountain, Radio } from 'lucide-react';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { SystemStatus } from '../types';
import { useWebSocketEvent } from '../hooks/useWebSocket';

const NAV_ITEMS = [
  { to: '/command-center', label: 'Command Center' },
  { to: '/live', label: 'Live Monitoring' },
  { to: '/incidents', label: 'Incidents' },
  { to: '/evacuation', label: 'Evacuation' },
  { to: '/sensors', label: 'Sensors' },
  { to: '/historical', label: 'Historical Events' },
  { to: '/system', label: 'System' },
];

export function TopNav({ wsConnected }: { wsConnected: boolean }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    api.system
      .status()
      .then(setStatus)
      .catch(() => setStatus(null));
    const interval = setInterval(() => {
      api.system
        .status()
        .then(setStatus)
        .catch(() => setStatus(null));
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Nudge the sensor-online count live as sensor_reading events arrive,
  // without waiting for the next poll (section 27: only affected UI updates).
  useWebSocketEvent('sensor_reading', () => {
    setStatus((prev) => prev);
  });

  return (
    <header className="border-b border-base-700 bg-base-900/95 backdrop-blur px-5 py-3 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Mountain className="w-6 h-6 text-status-live" strokeWidth={2.2} />
          </div>
          <div className="leading-none">
            <div className="font-extrabold text-[15px] tracking-tight text-slate-100">
              TERRAIN SENTINELS
            </div>
            <div className="text-[10px] text-slate-500 tracking-widest font-medium mt-0.5">
              HYPERLOCAL DISASTER INTELLIGENCE
            </div>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                clsx(
                  'px-3 py-1.5 rounded text-[13px] font-medium transition-colors',
                  isActive
                    ? 'bg-base-700 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-base-800'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <Radio
            className={clsx('w-3.5 h-3.5', wsConnected ? 'text-status-live' : 'text-status-critical')}
          />
          <span
            className={clsx(
              'font-bold tracking-wider',
              wsConnected ? 'text-status-live' : 'text-status-critical'
            )}
          >
            {wsConnected ? 'LIVE' : 'DISCONNECTED'}
          </span>
        </div>
        <div className="mono-nums text-slate-400">
          {status ? `${status.sensor_nodes.online}/${status.sensor_nodes.total}` : '—/—'} NODES
          ONLINE
        </div>
        <div
          className={clsx(
            'font-semibold px-2 py-1 rounded text-[11px] tracking-wide',
            status?.backend.status === 'HEALTHY'
              ? 'bg-status-safe/15 text-status-safe'
              : 'bg-status-critical/15 text-status-critical'
          )}
        >
          SYSTEM {status?.backend.status ?? 'UNKNOWN'}
        </div>
      </div>
    </header>
  );
}
