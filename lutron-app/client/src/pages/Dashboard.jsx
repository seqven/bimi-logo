import { useLutronStore } from '../store/useLutronStore';
import DeviceCard from '../components/DeviceCard';

export default function Dashboard() {
  const favorites = useLutronStore((s) => s.favorites);
  const devices   = useLutronStore((s) => s.devices);
  const setTab    = useLutronStore((s) => s.setActiveTab);

  const favDevices = favorites
    .map((id) => devices[id])
    .filter(Boolean);

  if (favDevices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-4 px-8 text-slate-500">
        <svg className="w-14 h-14 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
        <div className="text-center space-y-1">
          <p className="text-sm font-medium text-slate-300">Dashboard is empty</p>
          <p className="text-xs">Pin favourite devices from the Rooms or Devices tab using the ★ star icon.</p>
        </div>
        <button
          onClick={() => setTab('rooms')}
          className="mt-2 px-4 py-2 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/30 text-sm font-medium hover:bg-amber-400/30 transition-colors"
        >
          Browse Rooms
        </button>
      </div>
    );
  }

  return (
    <div className="px-3 pt-4">
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-sm font-semibold text-slate-300">Favourites</h2>
        <span className="text-xs text-slate-500">{favDevices.length} pinned</span>
      </div>
      <div className="space-y-2 pb-4">
        {favDevices.map((dev) => (
          <DeviceCard
            key={dev.id ?? `${dev.id}_${dev.component}`}
            device={dev}
            showFavoriteToggle
          />
        ))}
      </div>
    </div>
  );
}
