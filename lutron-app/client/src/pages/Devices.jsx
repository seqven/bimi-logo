import { useState, useMemo } from 'react';
import { useLutronStore } from '../store/useLutronStore';
import DeviceCard from '../components/DeviceCard';

const ALL_TYPES = ['All', 'DIMMER', 'SWITCH', 'SHADEGRP', 'SHADE', 'SCENE', 'HVAC'];

const TYPE_LABELS = {
  DIMMER: 'Dimmer', SWITCH: 'Switch', SHADEGRP: 'Shade', SHADE: 'Shade',
  SCENE: 'Scene', HVAC: 'HVAC',
};

export default function Devices() {
  const devices = useLutronStore((s) => s.devices);
  const rooms   = useLutronStore((s) => s.rooms);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const deviceList = useMemo(() => {
    let list = Object.values(devices);
    if (typeFilter !== 'All') {
      list = list.filter((d) =>
        d.deviceType === typeFilter || (typeFilter === 'SHADEGRP' && d.deviceType === 'SHADE'),
      );
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.roomName?.toLowerCase().includes(q) ||
          String(d.id).includes(q),
      );
    }
    return list.sort((a, b) => {
      const r = (a.roomName ?? '').localeCompare(b.roomName ?? '');
      return r !== 0 ? r : a.name.localeCompare(b.name);
    });
  }, [devices, search, typeFilter]);

  // Build type filter tabs only for types present in data
  const presentTypes = useMemo(() => {
    const types = new Set(Object.values(devices).map((d) => d.deviceType));
    return ['All', ...ALL_TYPES.slice(1).filter((t) => types.has(t) || (t === 'SHADEGRP' && types.has('SHADE')))];
  }, [devices]);

  if (Object.keys(devices).length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-slate-500 px-6">
        <svg className="w-12 h-12 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
        </svg>
        <p className="text-center text-sm">No devices configured yet.<br />Go to Settings to add devices.</p>
      </div>
    );
  }

  return (
    <div className="px-3 pt-4 space-y-3">
      {/* Search bar */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Search devices or rooms…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >✕</button>
        )}
      </div>

      {/* Type filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {presentTypes.map((t) => (
          <button
            key={t}
            onClick={() => setTypeFilter(t)}
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors
              ${typeFilter === t
                ? 'bg-amber-400 text-slate-900'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
          >
            {t === 'All' ? 'All' : (TYPE_LABELS[t] ?? t)}
          </button>
        ))}
      </div>

      {/* Count */}
      <p className="text-xs text-slate-500 px-1">{deviceList.length} device{deviceList.length !== 1 ? 's' : ''}</p>

      {/* Device list */}
      <div className="space-y-2 pb-4">
        {deviceList.length === 0 ? (
          <p className="text-center text-slate-500 text-sm py-8">No devices match your search.</p>
        ) : (
          deviceList.map((dev) => (
            <DeviceCard key={dev.id ?? `${dev.id}_${dev.component}`} device={dev} showFavoriteToggle />
          ))
        )}
      </div>
    </div>
  );
}
