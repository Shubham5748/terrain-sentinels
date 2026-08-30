import clsx from 'clsx';
import type { RiskLevel } from '../types';
import { riskBgClass, riskTextClass, riskBorderClass } from '../services/riskDisplay';

export function StatusBadge({ level, pulse = false }: { level: RiskLevel; pulse?: boolean }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold tracking-wider border',
        riskBgClass[level],
        riskTextClass[level],
        riskBorderClass[level]
      )}
    >
      {pulse && (level === 'CRITICAL' || level === 'HIGH') && (
        <span className="relative flex h-1.5 w-1.5">
          <span
            className={clsx(
              'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
              level === 'CRITICAL' ? 'bg-status-critical' : 'bg-status-high'
            )}
          />
          <span
            className={clsx(
              'relative inline-flex rounded-full h-1.5 w-1.5',
              level === 'CRITICAL' ? 'bg-status-critical' : 'bg-status-high'
            )}
          />
        </span>
      )}
      {level}
    </span>
  );
}
