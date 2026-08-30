import { Panel } from './Panel';
import type { EventStreamEntry } from '../types';

export function IncidentTimeline({ events }: { events: EventStreamEntry[] }) {
  return (
    <Panel title="Incident Timeline" className="h-full">
      <div className="p-2 overflow-y-auto h-full max-h-56">
        {events.length === 0 && (
          <div className="text-xs text-slate-500 p-2">Awaiting live events…</div>
        )}
        {events.map((e, i) => (
          <div
            key={i}
            className="flex items-start gap-2 px-2 py-1.5 text-[11px] border-b border-base-800 last:border-0"
          >
            <span className="mono-nums text-slate-600 shrink-0">{e.timestamp}</span>
            <span className="text-status-live font-semibold shrink-0">{e.source}</span>
            <span className="text-slate-400 shrink-0">{e.channel}</span>
            <span className="text-slate-300 truncate">{e.message}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
