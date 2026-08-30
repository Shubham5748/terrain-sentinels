import { useEffect, useState } from 'react';
import { Panel } from '../components/Panel';
import { StatusBadge } from '../components/StatusBadge';
import { CommandMap } from '../map/CommandMap';
import { api } from '../services/api';
import type { Village, Shelter, Road, EvacuationPlan, H3CellState } from '../types';

export function EvacuationPage() {
  const [villages, setVillages] = useState<Village[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [roads, setRoads] = useState<Road[]>([]);
  const [cells, setCells] = useState<H3CellState[]>([]);
  const [selected, setSelected] = useState<Village | null>(null);
  const [plan, setPlan] = useState<EvacuationPlan | null>(null);

  useEffect(() => {
    Promise.all([api.villages.list(), api.shelters.list(), api.roads.list(), api.h3Cells.list()]).then(
      ([v, sh, r, c]) => {
        setVillages(v);
        setShelters(sh);
        setRoads(r);
        setCells(c);
        const atRisk = [...v].sort((a, b) => b.risk_score - a.risk_score)[0];
        if (atRisk) selectVillage(atRisk);
      }
    );
  }, []);

  async function selectVillage(v: Village) {
    setSelected(v);
    try {
      const p = await api.evacuation.plan(v.id);
      setPlan(p);
    } catch {
      setPlan(null);
    }
  }

  const routePath: [number, number][] | null =
    plan?.route && selected
      ? plan.route.path
          .map((node) => {
            const [kind, id] = node.split(':');
            if (kind === 'village') {
              const vv = villages.find((x) => x.id === Number(id));
              return vv ? ([vv.latitude, vv.longitude] as [number, number]) : null;
            }
            const sh = shelters.find((s) => s.id === Number(id));
            return sh ? ([sh.latitude, sh.longitude] as [number, number]) : null;
          })
          .filter((c): c is [number, number] => c !== null)
      : null;

  return (
    <div className="p-4 grid grid-cols-1 lg:grid-cols-[320px_1fr_340px] gap-3 h-full min-h-0">
      <Panel title="Affected Villages">
        <div className="p-2 overflow-y-auto h-full">
          {[...villages]
            .sort((a, b) => b.risk_score - a.risk_score)
            .map((v) => (
              <button
                key={v.id}
                onClick={() => selectVillage(v)}
                className={`w-full text-left p-2.5 rounded mb-1.5 border ${
                  selected?.id === v.id ? 'border-status-live/50 bg-base-800' : 'border-base-700 bg-base-800/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-slate-200">{v.name}</span>
                  <StatusBadge level={v.risk_level} />
                </div>
                <div className="text-[11px] text-slate-500">Pop {v.population.toLocaleString()}</div>
              </button>
            ))}
        </div>
      </Panel>

      <Panel title="Route Planner">
        <div className="w-full h-full min-h-[320px]">
          <CommandMap
            villages={villages}
            sensors={[]}
            shelters={shelters}
            cells={cells}
            selectedVillageId={selected?.id}
            onSelectVillage={selectVillage}
            routePath={routePath}
            layers={{ risk: true, sensors: false, shelters: true }}
          />
        </div>
      </Panel>

      <Panel title="Evacuation Plan">
        {plan && selected ? (
          <div className="p-4 flex flex-col gap-3">
            <div className="text-sm font-bold text-slate-100">{plan.village.name}</div>
            <div className="text-xs text-slate-400">Population {plan.village.population.toLocaleString()}</div>

            {plan.status === 'ok' && plan.shelter && plan.route ? (
              <>
                <div className="pt-2 border-t border-base-700">
                  <div className="text-[10px] text-slate-500 uppercase">Recommended Shelter</div>
                  <div className="text-sm font-semibold text-slate-100">{plan.shelter.name}</div>
                  <div className="text-[11px] text-slate-500">
                    Occupancy {plan.shelter.current_occupancy}/{plan.shelter.capacity}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Route</div>
                  <div className="text-sm text-slate-200">
                    {plan.route.distance_km} km · {plan.route.time_minutes} min
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-status-critical">No shelter with capacity is currently reachable.</div>
            )}

            {plan.blocked_roads.length > 0 && (
              <div className="pt-2 border-t border-base-700">
                <div className="text-[10px] text-slate-500 uppercase mb-1">Road Conditions</div>
                {plan.blocked_roads.map((r) => (
                  <div key={r.id} className="text-[12px] text-status-critical">
                    {r.name} — BLOCKED
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 text-sm text-slate-500">Select a village.</div>
        )}
      </Panel>
    </div>
  );
}
