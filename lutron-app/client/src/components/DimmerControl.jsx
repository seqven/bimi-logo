import { useState, useCallback } from 'react';
import { useWS } from '../hooks/WsContext';
import { useLutronStore } from '../store/useLutronStore';
import FadeSelector from './FadeSelector';

export default function DimmerControl({ device, compact = false }) {
  const send          = useWS();
  const rawLevel      = useLutronStore((s) => s.state[device.id]?.level);
  const setLocalLevel = useLutronStore((s) => s.setLocalLevel);
  const [fade, setFade] = useState('');

  const level = rawLevel ?? 0;
  const pct   = `${level}%`;

  const sendLevel = useCallback((val) => {
    send({ type: 'SET_LEVEL', id: device.id, level: val, fade });
  }, [send, device.id, fade]);

  const handleSlider = (e) => {
    const val = parseFloat(e.target.value);
    setLocalLevel(device.id, val);
    sendLevel(val);
  };

  const toggle = () => sendLevel(level > 0 ? 0 : 100);

  if (compact) {
    return (
      <div className="flex items-center gap-3 w-full">
        <button
          onClick={toggle}
          className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center transition-colors
            ${level > 0 ? 'bg-amber-400 text-slate-900' : 'bg-slate-600 text-slate-400'}`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.347.347a3.5 3.5 0 006.05 3.5H6.5a3.5 3.5 0 006.05-3.5l-.347-.347z" />
          </svg>
        </button>
        <input
          type="range" min="0" max="100" step="1"
          value={level}
          onChange={handleSlider}
          style={{ '--slider-pct': pct }}
          className="slider flex-1"
        />
        <span className="text-xs text-slate-400 w-9 text-right tabular-nums">{Math.round(level)}%</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          onClick={toggle}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors
            ${level > 0 ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40' : 'bg-slate-700 text-slate-400 border border-slate-600'}`}
        >
          <span className={`w-2 h-2 rounded-full ${level > 0 ? 'bg-amber-400' : 'bg-slate-500'}`} />
          {level > 0 ? 'On' : 'Off'}
        </button>
        <span className="text-xl font-semibold tabular-nums text-amber-300">{Math.round(level)}%</span>
      </div>
      <input
        type="range" min="0" max="100" step="1"
        value={level}
        onChange={handleSlider}
        style={{ '--slider-pct': pct }}
        className="slider w-full"
      />
      <div className="flex gap-2 justify-between">
        {[0, 25, 50, 75, 100].map((v) => (
          <button
            key={v}
            onClick={() => { setLocalLevel(device.id, v); sendLevel(v); }}
            className="flex-1 py-1 rounded text-xs font-medium bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
          >{v}%</button>
        ))}
      </div>
      <FadeSelector value={fade} onChange={setFade} />
    </div>
  );
}
