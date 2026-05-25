import { useState, useCallback } from 'react';
import { useWS } from '../hooks/WsContext';

export default function SceneButton({ device, compact = false }) {
  const send    = useWS();
  const [fired, setFired] = useState(false);

  const trigger = useCallback(() => {
    send({ type: 'TRIGGER_SCENE', id: device.id, component: device.component });
    setFired(true);
    setTimeout(() => setFired(false), 1200);
  }, [send, device.id, device.component]);

  if (compact) {
    return (
      <button
        onClick={trigger}
        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all
          ${fired
            ? 'bg-violet-400 text-white scale-95'
            : 'bg-violet-500/20 text-violet-300 border border-violet-500/30 hover:bg-violet-500/30'
          }`}
      >
        {fired ? '✓ Activated' : 'Activate'}
      </button>
    );
  }

  return (
    <button
      onClick={trigger}
      className={`w-full py-3 rounded-lg text-sm font-semibold transition-all
        ${fired
          ? 'bg-violet-500 text-white scale-98 shadow-lg shadow-violet-500/30'
          : 'bg-violet-500/20 text-violet-300 border border-violet-500/30 hover:bg-violet-500/30 active:scale-95'
        }`}
    >
      {fired ? '✓ Scene Activated' : 'Activate Scene'}
    </button>
  );
}
