import { useState, useCallback } from 'react';
import { useWS } from '../hooks/WsContext';
import { useLutronStore } from '../store/useLutronStore';

export default function ShadeControl({ device, compact = false }) {
  const send   = useWS();
  const stored = useLutronStore((s) => s.state[device.id]);
  const setLocal = useLutronStore((s) => s.setLocalLevel);
  const [tilt, setTiltLocal] = useState(50);

  const level  = stored?.level ?? 0;
  const pct    = `${level}%`;
  const hasTilt = device.hasTilt ?? false;

  const sendShade = useCallback((val) => {
    send({ type: 'SET_SHADE', id: device.id, level: val });
  }, [send, device.id]);

  const handleSlider = (e) => {
    const val = parseFloat(e.target.value);
    setLocal(device.id, val);
    sendShade(val);
  };

  const handleTilt = (e) => {
    const val = parseFloat(e.target.value);
    setTiltLocal(val);
    send({ type: 'SET_SHADE_LIFT_TILT', id: device.id, lift: level, tilt: val });
  };

  if (compact) {
    return (
      <div className="flex items-center gap-3 w-full">
        <button
          onClick={() => { setLocal(device.id, 0); sendShade(0); }}
          className="w-7 h-7 rounded flex items-center justify-center bg-slate-600 hover:bg-slate-500 text-slate-300 transition-colors shrink-0"
          title="Close"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <input
          type="range" min="0" max="100" step="1"
          value={level}
          onChange={handleSlider}
          style={{ '--slider-pct': pct, '--slider-fill': '#38bdf8' }}
          className="slider shade flex-1"
        />
        <button
          onClick={() => { setLocal(device.id, 100); sendShade(100); }}
          className="w-7 h-7 rounded flex items-center justify-center bg-slate-600 hover:bg-slate-500 text-slate-300 transition-colors shrink-0"
          title="Open"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>
        <span className="text-xs text-slate-400 w-9 text-right tabular-nums">{Math.round(level)}%</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => { setLocal(device.id, 100); sendShade(100); }}
            className="px-3 py-1.5 rounded-full text-sm bg-sky-500/20 text-sky-300 border border-sky-500/30 hover:bg-sky-500/30 transition-colors"
          >Open</button>
          <button
            onClick={() => { setLocal(device.id, 0); sendShade(0); }}
            className="px-3 py-1.5 rounded-full text-sm bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 transition-colors"
          >Close</button>
        </div>
        <span className="text-xl font-semibold tabular-nums text-sky-300">{Math.round(level)}%</span>
      </div>

      <input
        type="range" min="0" max="100" step="1"
        value={level}
        onChange={handleSlider}
        style={{ '--slider-pct': pct, '--slider-fill': '#38bdf8' }}
        className="slider shade w-full"
      />

      {hasTilt && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Tilt</span>
            <span className="tabular-nums">{Math.round(tilt)}°</span>
          </div>
          <input
            type="range" min="0" max="100" step="1"
            value={tilt}
            onChange={handleTilt}
            style={{ '--slider-pct': `${tilt}%`, '--slider-fill': '#818cf8' }}
            className="slider w-full"
          />
        </div>
      )}
    </div>
  );
}
