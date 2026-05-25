/**
 * Unified expandable card for a single device.
 * Renders the correct control component based on deviceType.
 * Used by Rooms, Devices, and Dashboard pages.
 */
import { useState } from 'react';
import { useLutronStore } from '../store/useLutronStore';
import DimmerControl from './DimmerControl';
import SwitchControl from './SwitchControl';
import ShadeControl from './ShadeControl';
import SceneButton from './SceneButton';
import HVACControl from './HVACControl';

const TYPE_META = {
  DIMMER:  { label: 'Dimmer',      color: 'text-amber-400',  dot: 'bg-amber-400'  },
  SWITCH:  { label: 'Switch',      color: 'text-amber-300',  dot: 'bg-amber-300'  },
  SHADE:   { label: 'Shade',       color: 'text-sky-400',    dot: 'bg-sky-400'    },
  SHADEGRP:{ label: 'Shade Group', color: 'text-sky-400',    dot: 'bg-sky-400'    },
  SCENE:   { label: 'Scene',       color: 'text-violet-400', dot: 'bg-violet-400' },
  HVAC:    { label: 'HVAC',        color: 'text-emerald-400',dot: 'bg-emerald-400'},
  CCO:     { label: 'Output',      color: 'text-slate-400',  dot: 'bg-slate-400'  },
};

function ActiveIndicator({ device }) {
  const level = useLutronStore((s) => s.state[device.id]?.level);
  const meta  = TYPE_META[device.deviceType] ?? TYPE_META.DIMMER;
  const isOn  = (level ?? 0) > 0;

  if (device.deviceType === 'SCENE' || device.deviceType === 'HVAC') return null;
  return (
    <span className={`w-2 h-2 rounded-full shrink-0 transition-colors
      ${isOn ? meta.dot : 'bg-slate-600'}`} />
  );
}

function InlineControl({ device }) {
  const { deviceType } = device;
  if (deviceType === 'DIMMER')   return <DimmerControl device={device} compact />;
  if (deviceType === 'SWITCH')   return <SwitchControl device={device} compact />;
  if (deviceType === 'SHADE' || deviceType === 'SHADEGRP') return <ShadeControl device={device} compact />;
  if (deviceType === 'SCENE')    return <SceneButton   device={device} compact />;
  if (deviceType === 'HVAC')     return <HVACControl   device={device} compact />;
  return null;
}

function ExpandedControl({ device }) {
  const { deviceType } = device;
  if (deviceType === 'DIMMER')   return <DimmerControl device={device} />;
  if (deviceType === 'SWITCH')   return <SwitchControl device={device} />;
  if (deviceType === 'SHADE' || deviceType === 'SHADEGRP') return <ShadeControl device={device} />;
  if (deviceType === 'SCENE')    return <SceneButton   device={device} />;
  if (deviceType === 'HVAC')     return <HVACControl   device={device} />;
  return null;
}

export default function DeviceCard({ device, showFavoriteToggle = false, forceExpand = false }) {
  const [expanded, setExpanded] = useState(false);
  const favorites       = useLutronStore((s) => s.favorites);
  const toggleFavorite  = useLutronStore((s) => s.toggleFavorite);
  const meta = TYPE_META[device.deviceType] ?? TYPE_META.DIMMER;
  const isFav = favorites.includes(String(device.id ?? `${device.id}_${device.component}`));
  const isExpandable = !['SWITCH', 'SCENE'].includes(device.deviceType);

  const open = forceExpand || expanded;

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
      {/* Header row */}
      <div
        className={`flex items-center gap-3 px-4 py-3 ${isExpandable ? 'cursor-pointer hover:bg-slate-750/30' : ''}`}
        onClick={() => isExpandable && !forceExpand && setExpanded((v) => !v)}
      >
        <ActiveIndicator device={device} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-white truncate">{device.name}</div>
          <div className={`text-xs ${meta.color}`}>{meta.label}</div>
        </div>

        {/* Inline control for simple devices */}
        {!open && (
          <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
            <InlineControl device={device} />
          </div>
        )}

        {/* Favourite star */}
        {showFavoriteToggle && (
          <button
            onClick={(e) => { e.stopPropagation(); toggleFavorite(String(device.id ?? `${device.id}_${device.component}`)); }}
            className={`shrink-0 p-1 rounded transition-colors ${isFav ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'}`}
            title={isFav ? 'Remove from dashboard' : 'Add to dashboard'}
          >
            <svg className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </button>
        )}

        {/* Expand chevron */}
        {isExpandable && !forceExpand && (
          <svg
            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </div>

      {/* Expanded control panel */}
      {open && (
        <div className="px-4 pb-4 border-t border-slate-700/50 pt-3">
          <ExpandedControl device={device} />
        </div>
      )}
    </div>
  );
}
