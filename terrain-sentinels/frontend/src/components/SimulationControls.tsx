import { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { Panel } from './Panel';
import { api } from '../services/api';

const PRESETS = [
  { key: 'NORMAL', label: 'NORMAL' },
  { key: 'HEAVY_RAIN', label: 'HEAVY RAIN' },
  { key: 'FLOOD_ESCALATION', label: 'FLOOD ESCALATION' },
  { key: 'LANDSLIDE_PRECURSOR', label: 'LANDSLIDE PRECURSOR' },
];

export function SimulationControls() {
  const [rainfall, setRainfall] = useState(10);
  const [soil, setSoil] = useState(30);
  const [water, setWater] = useState(1.5);
  const [tilt, setTilt] = useState(0.5);
  const [running, setRunning] = useState(false);
  const [pending, setPending] = useState(false);

  async function publish(field: string, value: number) {
    setPending(true);
    try {
      await api.simulation.control({ [field]: value });
    } finally {
      setPending(false);
    }
  }

  async function applyPreset(preset: string) {
    setPending(true);
    try {
      await api.simulation.preset(preset);
      if (preset === 'RESET') {
        setRainfall(3);
        setSoil(22);
        setWater(0.8);
        setTilt(0.1);
      }
    } finally {
      setPending(false);
    }
  }

  async function runDisaster() {
    setRunning(true);
    await api.simulation.runDisaster();
    setTimeout(() => setRunning(false), 22000);
  }

  return (
    <Panel title="Simulation Controls" className="h-full">
      <div className="p-4 flex flex-col gap-4">
        <button
          onClick={runDisaster}
          disabled={running}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded font-bold text-sm tracking-wide bg-status-critical/15 text-status-critical border border-status-critical/40 hover:bg-status-critical/25 transition-colors disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          {running ? 'SIMULATION RUNNING…' : 'RUN DISASTER SIMULATION'}
        </button>

        <SliderRow
          label="Rainfall"
          unit="mm/hr"
          min={0}
          max={100}
          value={rainfall}
          onChange={(v) => {
            setRainfall(v);
            publish('rainfall_mm_hr', v);
          }}
        />
        <SliderRow
          label="Soil moisture"
          unit="%"
          min={0}
          max={100}
          value={soil}
          onChange={(v) => {
            setSoil(v);
            publish('soil_moisture_pct', v);
          }}
        />
        <SliderRow
          label="River level"
          unit="m"
          min={0}
          max={8}
          step={0.1}
          value={water}
          onChange={(v) => {
            setWater(v);
            publish('water_level_m', v);
          }}
        />
        <SliderRow
          label="Ground tilt"
          unit="°"
          min={0}
          max={10}
          step={0.1}
          value={tilt}
          onChange={(v) => {
            setTilt(v);
            publish('tilt_deg', v);
          }}
        />

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => applyPreset(p.key)}
              disabled={pending}
              className="text-[11px] font-semibold py-1.5 rounded bg-base-800 border border-base-700 text-slate-300 hover:bg-base-700 transition-colors disabled:opacity-50"
            >
              {p.label}
            </button>
          ))}
          <button
            onClick={() => applyPreset('RESET')}
            disabled={pending}
            className="col-span-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold py-1.5 rounded bg-base-800 border border-base-700 text-slate-400 hover:bg-base-700 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3 h-3" /> RESET
          </button>
        </div>
      </div>
    </Panel>
  );
}

function SliderRow({
  label,
  unit,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] text-slate-400 font-medium">{label}</span>
        <span className="text-[11px] mono-nums text-slate-300 font-semibold">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-status-live"
      />
    </div>
  );
}
