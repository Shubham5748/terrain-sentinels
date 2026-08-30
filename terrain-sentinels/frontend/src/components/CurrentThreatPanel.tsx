import { TrendingUp, TrendingDown, Minus, Users } from 'lucide-react';
import clsx from 'clsx';
import { Panel } from './Panel';
import { StatusBadge } from './StatusBadge';
import { formatEventType, riskTextClass } from '../services/riskDisplay';
import type { Village, Alert } from '../types';

export function CurrentThreatPanel({
  village,
  alert,
}: {
  village: Village | null;
  alert: Alert | null;
}) {
  if (!village) {
    return (
      <Panel title="Current Situation" className="h-full">
        <div className="p-4 text-sm text-slate-500">No zone selected.</div>
      </Panel>
    );
  }

  const momentum = alert?.risk_score !== undefined ? null : null;

  return (
    <Panel title="Current Situation" className="h-full">
      <div
        className={clsx(
          'p-4 flex flex-col gap-3',
          village.risk_level === 'CRITICAL' && 'shadow-glow-critical',
          village.risk_level === 'HIGH' && 'shadow-glow-high'
        )}
      >
        <div className="flex items-center justify-between">
          <StatusBadge level={village.risk_level} pulse />
          <span className="text-[11px] text-slate-500 mono-nums">{village.h3_cell}</span>
        </div>

        <div>
          <div className="text-lg font-bold text-slate-100 leading-tight">{village.name}</div>
          {alert && (
            <div className="text-sm text-slate-400 mt-0.5">{formatEventType(alert.alert_type)}</div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <div className="text-[10px] text-slate-500 tracking-wider uppercase">Risk Score</div>
            <div className={clsx('text-3xl font-extrabold mono-nums', riskTextClass[village.risk_level])}>
              {village.risk_score.toFixed(0)}
              <span className="text-sm text-slate-500 font-medium">/100</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 tracking-wider uppercase">Risk Momentum</div>
            <div className="text-3xl font-extrabold mono-nums flex items-center gap-1 text-slate-200">
              {alert && alert.risk_score > 0 ? (
                <TrendingUp className="w-6 h-6 text-status-critical" />
              ) : (
                <Minus className="w-6 h-6 text-slate-500" />
              )}
            </div>
          </div>
        </div>

        {alert?.action_window_minutes !== undefined && alert?.action_window_minutes !== null && (
          <div className="pt-2 border-t border-base-700">
            <div className="text-[10px] text-slate-500 tracking-wider uppercase">
              Estimated Action Window
            </div>
            <div className="text-4xl font-extrabold mono-nums text-status-critical">
              {alert.action_window_minutes} <span className="text-lg text-slate-500">MIN</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Estimate based on current rate of change.
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-base-700 flex items-center gap-2 text-slate-300">
          <Users className="w-4 h-4 text-slate-500" />
          <span className="text-sm">
            Population Exposed: <span className="font-bold mono-nums">{village.population.toLocaleString()}</span>
          </span>
        </div>
      </div>
    </Panel>
  );
}
