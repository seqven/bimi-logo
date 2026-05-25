import { useState } from 'react';
import { useWS } from '../hooks/WsContext';
import { useLutronStore } from '../store/useLutronStore';
import DeviceCard from '../components/DeviceCard';

function RoomSection({ room, devices }) {
  const send = useWS();
  const [open, setOpen] = useState(true);

  const lights = devices.filter((d) => d.deviceType === 'DIMMER' || d.deviceType === 'SWITCH');

  const allOff = (e) => {
    e.stopPropagation();
    send({ type: 'ALL_OFF', roomId: room.id, fade: '00:02' });
  };
  const allOn = (e) => {
    e.stopPropagation();
    send({ type: 'ALL_ON', roomId: room.id, fade: '00:02' });
  };

  return (
    <section className="mb-4">
      {/* Room header */}
      <button
        className="w-full flex items-center justify-between px-4 py-3 bg-slate-800/60 hover:bg-slate-800 rounded-xl mb-2 transition-colors"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex items-center gap-2">
          <svg
            className={`w-4 h-4 text-slate-500 transition-transform ${open ? 'rotate-0' : '-rotate-90'}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
          <span className="font-semibold text-white">{room.name}</span>
          <span className="text-xs text-slate-500">{devices.length} device{devices.length !== 1 ? 's' : ''}</span>
        </div>
        {lights.length > 0 && (
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={allOn}
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-400/20 text-amber-300 border border-amber-400/30 hover:bg-amber-400/30 transition-colors"
            >All On</button>
            <button
              onClick={allOff}
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-700 text-slate-400 border border-slate-600 hover:bg-slate-600 transition-colors"
            >All Off</button>
          </div>
        )}
      </button>

      {open && (
        <div className="space-y-2 px-1">
          {devices.map((dev) => (
            <DeviceCard key={dev.id ?? `${dev.id}_${dev.component}`} device={dev} showFavoriteToggle />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Rooms() {
  const rooms   = useLutronStore((s) => s.rooms);
  const devices = useLutronStore((s) => s.devices);

  const roomList = Object.values(rooms).sort((a, b) => a.name.localeCompare(b.name));
  const deviceList = Object.values(devices);

  if (roomList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-slate-500 px-6">
        <svg className="w-12 h-12 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        <p className="text-center text-sm">No rooms configured yet.<br />Go to Settings to import your HWQS layout or add devices manually.</p>
      </div>
    );
  }

  return (
    <div className="px-3 pt-4">
      {roomList.map((room) => {
        const roomDevices = deviceList.filter((d) => d.roomId === room.id);
        if (roomDevices.length === 0) return null;
        return <RoomSection key={room.id} room={room} devices={roomDevices} />;
      })}
    </div>
  );
}
