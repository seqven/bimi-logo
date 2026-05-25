import { useCallback } from 'react';
import { useWS } from '../hooks/WsContext';
import { useLutronStore } from '../store/useLutronStore';

const MODES = [
  { value: '1', label: 'Off' },
  { value: '3', label: 'Cool' },
  { value: '2', label: 'Heat' },
  { value: '4', label: 'Auto' },
];

const MODE_COLORS = {
  '1': 'bg-slate-600 text-slate-300',
  '2': 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  '3': 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
  '4': 'bg-violet-500/20 text-violet-300 border border-violet-500/30',
};

export default function HVACControl({ device, compact = false }) {
  const send = useWS();
  const hvac = useLutronStore((s) => s.state[device.id]?.hvac) ?? {};

  const currentTemp  = hvac.currentTemp != null ? parseFloat(hvac.currentTemp).toFixed(1) : '--';
  const heatSetpoint = hvac.heatSetpoint != null ? parseFloat(hvac.heatSetpoint) : 68;
  const coolSetpoint = hvac.coolSetpoint != null ? parseFloat(hvac.coolSetpoint) : 74;
  const mode         = hvac.mode ?? '1';
  const fan          = hvac.fan ?? '1';

  const setMode = useCallback((m) => {
    send({ type: 'SET_HVAC', id: device.id, action: 3, value: m });
  }, [send, device.id]);

  const adjustHeat = useCallback((delta) => {
    const next = Math.round(heatSetpoint + delta);
    send({ type: 'SET_HVAC', id: device.id, action: 1, value: next });
  }, [send, device.id, heatSetpoint]);

  const adjustCool = useCallback((delta) => {
    const next = Math.round(coolSetpoint + delta);
    send({ type: 'SET_HVAC', id: device.id, action: 2, value: next });
  }, [send, device.id, coolSetpoint]);

  const toggleFan = useCallback(() => {
    send({ type: 'SET_HVAC', id: device.id, action: 4, value: fan === '1' ? '2' : '1' });
  }, [send, device.id, fan]);

  if (compact) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="text-emerald-300 font-semibold tabular-nums">{currentTemp}°</span>
        <span className="text-slate-400 tabular-nums">
          {heatSetpoint}° / {coolSetpoint}°
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${MODE_COLORS[mode]}`}>
          {MODES.find((m) => m.value === mode)?.label ?? mode}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Current temp */}
      <div className="text-center">
        <div className="text-4xl font-light text-emerald-300 tabular-nums">{currentTemp}°F</div>
        <div className="text-xs text-slate-400 mt-0.5">Current temperature</div>
      </div>

      {/* Mode selector */}
      <div className="grid grid-cols-4 gap-1.5">
        {MODES.map((m) => (
          <button
            key={m.value}
            onClick={() => setMode(m.value)}
            className={`py-1.5 rounded-lg text-xs font-medium transition-colors
              ${mode === m.value ? MODE_COLORS[m.value] + ' ring-1 ring-current' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Setpoints */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-700/50 rounded-lg p-3 space-y-2">
          <div className="text-xs text-orange-400 font-medium">Heat</div>
          <div className="flex items-center justify-between">
            <button onClick={() => adjustHeat(-1)} className="w-8 h-8 rounded-full bg-slate-600 hover:bg-slate-500 text-slate-200 text-lg leading-none transition-colors">−</button>
            <span className="text-xl font-semibold tabular-nums text-orange-300">{heatSetpoint}°</span>
            <button onClick={() => adjustHeat(+1)} className="w-8 h-8 rounded-full bg-slate-600 hover:bg-slate-500 text-slate-200 text-lg leading-none transition-colors">+</button>
          </div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-3 space-y-2">
          <div className="text-xs text-sky-400 font-medium">Cool</div>
          <div className="flex items-center justify-between">
            <button onClick={() => adjustCool(-1)} className="w-8 h-8 rounded-full bg-slate-600 hover:bg-slate-500 text-slate-200 text-lg leading-none transition-colors">−</button>
            <span className="text-xl font-semibold tabular-nums text-sky-300">{coolSetpoint}°</span>
            <button onClick={() => adjustCool(+1)} className="w-8 h-8 rounded-full bg-slate-600 hover:bg-slate-500 text-slate-200 text-lg leading-none transition-colors">+</button>
          </div>
        </div>
      </div>

      {/* Fan */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-400">Fan</span>
        <button
          onClick={toggleFan}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors
            ${fan === '2' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' : 'bg-slate-700 text-slate-400'}`}
        >
          {fan === '2' ? 'On' : 'Auto'}
        </button>
      </div>
    </div>
  );
}
