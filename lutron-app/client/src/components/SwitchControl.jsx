import { useState, useCallback } from 'react';
import { useWS } from '../hooks/WsContext';
import { useLutronStore } from '../store/useLutronStore';

export default function SwitchControl({ device, compact = false }) {
  const send     = useWS();
  const rawLevel = useLutronStore((s) => s.state[device.id]?.level);
  const setLocal = useLutronStore((s) => s.setLocalLevel);

  const on = (rawLevel ?? 0) > 0;

  const toggle = useCallback(() => {
    const next = on ? 0 : 100;
    setLocal(device.id, next);
    send({ type: 'SET_LEVEL', id: device.id, level: next, fade: '' });
  }, [send, device.id, on, setLocal]);

  if (compact) {
    return (
      <button
        onClick={toggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors
          ${on ? 'bg-amber-400' : 'bg-slate-600'}`}
      >
        <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transform transition-transform
          ${on ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    );
  }

  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm font-medium ${on ? 'text-amber-300' : 'text-slate-400'}`}>
        {on ? 'On' : 'Off'}
      </span>
      <button
        onClick={toggle}
        className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors
          ${on ? 'bg-amber-400' : 'bg-slate-600'}`}
      >
        <span className={`inline-block w-5 h-5 bg-white rounded-full shadow transform transition-transform
          ${on ? 'translate-x-8' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}
