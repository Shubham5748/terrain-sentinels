import { HelpCircle } from 'lucide-react';
import type { Alert } from '../types';

export function WhyThisAlert({ alert }: { alert: Alert | null }) {
  if (!alert) return null;
  return (
    <div className="px-4 py-3 bg-base-800 border border-base-700 rounded-md">
      <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-2">
        <HelpCircle className="w-3.5 h-3.5" />
        Why this alert?
      </div>
      <ul className="space-y-1.5">
        {alert.reasons.map((reason, i) => (
          <li key={i} className="text-[13px] text-slate-300 flex gap-2">
            <span className="text-status-live shrink-0">•</span>
            {reason}
          </li>
        ))}
      </ul>
    </div>
  );
}
