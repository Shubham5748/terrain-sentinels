import clsx from 'clsx';
import { Panel } from './Panel';
import type { RiskBreakdown } from '../types';

const METRIC_META: { key: keyof RiskBreakdown; label: string; unitHint: string; note: string }[] = [
  { key: 'rainfall', label: 'Rainfall', unitHint: 'intensity', note: 'Driving surface runoff' },
  { key: 'soil_moisture', label: 'Soil Moisture', unitHint: 'saturation', note: 'Contributing to slope instability' },
  { key: 'water_level', label: 'Water Level', unitHint: 'river rise', note: 'Flood accumulation risk' },
  { key: 'ground_movement', label: 'Ground Tilt', unitHint: 'movement', note: 'Early landslide indicator' },
];

function levelFor(value: number): 'SAFE' | 'WATCH' | 'HIGH' | 'CRITICAL' {
  if (value >= 75) return 'CRITICAL';
  if (value >= 50) return 'HIGH';
  if (value >= 30) return 'WATCH';
  return 'SAFE';
}

const levelClass: Record<string, string> = {
  SAFE: 'text-status-safe',
  WATCH: 'text-status-watch',
  HIGH: 'text-status-high',
  CRITICAL: 'text-status-critical',
};

export function SensorConditionsPanel({ breakdown }: { breakdown: RiskBreakdown | null }) {
  return (
    <Panel title="Sensor Conditions" className="h-full">
      <div className="p-3 grid grid-cols-2 gap-2">
        {METRIC_META.map((m) => {
          const value = breakdown ? breakdown[m.key] : 0;
          const level = levelFor(value);
          return (
            <div key={m.key} className="bg-base-800 rounded p-2.5 border border-base-700">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">{m.label}</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className={clsx('text-xl font-extrabold mono-nums', levelClass[level])}>
                  {value.toFixed(0)}
                </span>
                <span className="text-[10px] text-slate-500">%</span>
              </div>
              <div className={clsx('text-[10px] font-bold tracking-wide', levelClass[level])}>{level}</div>
              <div className="text-[10px] text-slate-500 mt-1 leading-snug">{m.note}</div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
