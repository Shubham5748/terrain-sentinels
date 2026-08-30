import { AlertTriangle, ArrowRight, Clock, School } from 'lucide-react';
import { Panel } from './Panel';
import type { EvacuationPlan, Road } from '../types';

export function EvacuationPanel({
  plan,
  roads,
}: {
  plan: EvacuationPlan | null;
  roads: Road[];
}) {
  if (!plan) {
    return (
      <Panel title="Recommended Response" className="h-full">
        <div className="p-4 text-sm text-slate-500">
          No evacuation recommendation active. Select a HIGH or CRITICAL zone.
        </div>
      </Panel>
    );
  }

  if (plan.status === 'no_shelter_available') {
    return (
      <Panel title="Recommended Response" className="h-full">
        <div className="p-4 text-sm text-status-critical flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          No shelter with sufficient capacity is currently reachable.
        </div>
      </Panel>
    );
  }

  const villageOutRoads = roads.filter((r) => r.start_node === `village:${plan.village.id}`);
  const blockedRoads = villageOutRoads.filter((r) => r.risk_status === 'blocked');
  const clearRoad = villageOutRoads.find((r) => r.risk_status !== 'blocked');

  return (
    <Panel title="Recommended Response" className="h-full">
      <div className="p-4 flex flex-col gap-4">
        <div>
          <div className="text-[10px] text-slate-500 tracking-wider uppercase">Evacuate</div>
          <div className="text-lg font-bold text-slate-100">{plan.village.name}</div>
          <div className="text-sm text-slate-400">
            Population: <span className="mono-nums font-semibold">{plan.village.population.toLocaleString()}</span>
          </div>
        </div>

        <div>
          <div className="text-[10px] text-slate-500 tracking-wider uppercase mb-1.5">Priority</div>
          <div className="flex gap-1.5 flex-wrap">
            {['School', 'Hospital', 'Elderly zone'].map((p) => (
              <span
                key={p}
                className="text-[11px] px-2 py-0.5 rounded bg-status-critical/10 text-status-critical border border-status-critical/30"
              >
                {p}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-base-700">
          <School className="w-4 h-4 text-status-safe shrink-0" />
          <div>
            <div className="text-sm font-semibold text-slate-100">{plan.shelter?.name}</div>
            <div className="text-[11px] text-slate-500 mono-nums">
              Capacity {plan.shelter?.current_occupancy}/{plan.shelter?.capacity}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-status-live shrink-0" />
          <div className="text-sm">
            <span className="text-status-live font-bold">ROUTE B</span>
            <span className="text-slate-400"> · {plan.route?.time_minutes} min · {plan.route?.distance_km} km</span>
          </div>
        </div>

        {blockedRoads.length > 0 && (
          <div className="pt-2 border-t border-base-700 space-y-1">
            {blockedRoads.map((r) => (
              <div key={r.id} className="flex items-center gap-2 text-[12px]">
                <span className="text-status-critical font-bold">ROUTE A</span>
                <span className="px-1.5 py-0.5 rounded bg-status-critical/15 text-status-critical text-[10px] font-bold">
                  BLOCKED
                </span>
                <span className="text-slate-500">High landslide risk</span>
              </div>
            ))}
          </div>
        )}

        {clearRoad && (
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            {plan.village.name} <ArrowRight className="w-3 h-3" /> {plan.shelter?.name}
          </div>
        )}
      </div>
    </Panel>
  );
}
