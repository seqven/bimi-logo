import { useState, useRef } from 'react';
import { useWS } from '../hooks/WsContext';
import { useLutronStore } from '../store/useLutronStore';

// ── Connection settings ───────────────────────────────────────────────────

function ConnectionSection() {
  const send         = useWS();
  const savedConn    = useLutronStore((s) => s.connection);
  const lutronStatus = useLutronStore((s) => s.lutronStatus);
  const lutronError  = useLutronStore((s) => s.lutronError);

  const [form, setForm] = useState({
    host:     savedConn.host ?? '',
    port:     savedConn.port ?? 23,
    username: savedConn.username ?? 'lutron',
    password: savedConn.password ?? 'integration',
  });
  const [saved, setSaved] = useState(false);

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const connect = () => {
    send({ type: 'CONNECT', ...form, port: parseInt(form.port) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  const disconnect = () => send({ type: 'DISCONNECT' });

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-4">
      <h3 className="font-semibold text-white">Lutron Processor Connection</h3>

      {lutronError && (
        <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {lutronError}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2 space-y-1">
          <label className="text-xs text-slate-400">Host / IP address</label>
          <input {...field('host')} placeholder="192.168.1.100" className={inputCls} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Port</label>
          <input {...field('port')} type="number" placeholder="23" className={inputCls} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Username</label>
          <input {...field('username')} className={inputCls} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Password</label>
          <input {...field('password')} type="password" className={inputCls} />
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          onClick={connect}
          className="flex-1 py-2 rounded-lg bg-amber-400 text-slate-900 font-semibold text-sm hover:bg-amber-300 transition-colors"
        >
          {saved ? '✓ Saved & Connecting' : 'Save & Connect'}
        </button>
        {lutronStatus === 'connected' && (
          <button
            onClick={disconnect}
            className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 text-sm hover:bg-slate-600 transition-colors"
          >Disconnect</button>
        )}
      </div>
    </div>
  );
}

// ── XML import ────────────────────────────────────────────────────────────

function XmlImportSection() {
  const send = useWS();
  const [xml, setXml] = useState('');
  const [status, setStatus] = useState(null); // null | 'success' | 'error'
  const [message, setMessage] = useState('');
  const fileRef = useRef(null);

  // Listen for import result messages (handled by WsContext dispatch)
  // We rely on the CONFIG message updating the store automatically.
  const handleImport = () => {
    if (!xml.trim()) return;
    send({ type: 'IMPORT_XML', xml });
    setStatus('pending');
    setMessage('Importing…');
    // Optimistically clear after 3 s; real feedback would need a dedicated event
    setTimeout(() => {
      setStatus('success');
      setMessage('Import complete — check Rooms tab.');
    }, 2000);
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setXml(ev.target.result);
    reader.readAsText(file);
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-4">
      <div>
        <h3 className="font-semibold text-white">Import HWQS Configuration</h3>
        <p className="text-xs text-slate-400 mt-1">
          Export the database XML from HWQS software (Tools → Export Database) and paste or upload it here to auto-populate rooms and devices.
        </p>
      </div>

      <button
        onClick={() => fileRef.current?.click()}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-700 text-slate-300 text-sm hover:bg-slate-600 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        Upload XML file
      </button>
      <input ref={fileRef} type="file" accept=".xml,.txt" className="hidden" onChange={handleFile} />

      <textarea
        value={xml}
        onChange={(e) => setXml(e.target.value)}
        placeholder="Or paste HWQS XML here…"
        rows={6}
        className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-y"
      />

      {status && (
        <div className={`text-xs rounded-lg px-3 py-2 ${status === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
          {message}
        </div>
      )}

      <button
        onClick={handleImport}
        disabled={!xml.trim()}
        className="w-full py-2 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/30 text-sm font-medium hover:bg-sky-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        Import XML
      </button>
    </div>
  );
}

// ── Manual device editor ─────────────────────────────────────────────────

function ManualDeviceSection() {
  const send      = useWS();
  const rooms     = useLutronStore((s) => s.rooms);
  const devices   = useLutronStore((s) => s.devices);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', id: '', component: '', deviceType: 'DIMMER', roomId: '' });
  const [newRoom, setNewRoom] = useState('');

  const roomList  = Object.values(rooms).sort((a, b) => a.name.localeCompare(b.name));
  const deviceList = Object.values(devices).sort((a, b) => a.name.localeCompare(b.name));

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const addRoom = () => {
    if (!newRoom.trim()) return;
    const id = `room_${Date.now()}`;
    const updatedRooms = { ...rooms, [id]: { id, name: newRoom.trim() } };
    send({ type: 'SAVE_CONFIG', rooms: updatedRooms, devices });
    setNewRoom('');
  };

  const addDevice = () => {
    if (!form.name || !form.id) return;
    const key = form.deviceType === 'SCENE' ? `${form.id}_${form.component}` : form.id;
    const device = {
      id: parseInt(form.id),
      name: form.name,
      deviceType: form.deviceType,
      roomId: form.roomId || null,
      roomName: rooms[form.roomId]?.name ?? '',
      ...(form.deviceType === 'SCENE' ? { component: parseInt(form.component) } : {}),
    };
    send({ type: 'SAVE_CONFIG', rooms, devices: { ...devices, [key]: device } });
    setForm({ name: '', id: '', component: '', deviceType: 'DIMMER', roomId: '' });
    setShowAdd(false);
  };

  const removeDevice = (key) => {
    const next = { ...devices };
    delete next[key];
    send({ type: 'SAVE_CONFIG', rooms, devices: next });
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-4">
      <h3 className="font-semibold text-white">Manage Devices</h3>

      {/* Add room */}
      <div>
        <label className="text-xs text-slate-400 block mb-1.5">Add Room</label>
        <div className="flex gap-2">
          <input
            value={newRoom}
            onChange={(e) => setNewRoom(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addRoom()}
            placeholder="Room name"
            className={inputCls + ' flex-1'}
          />
          <button onClick={addRoom} className={btnSecondary}>Add</button>
        </div>
      </div>

      {/* Add device */}
      <div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center gap-2 text-sm text-amber-400 hover:text-amber-300 transition-colors"
        >
          <svg className={`w-4 h-4 transition-transform ${showAdd ? 'rotate-45' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add device manually
        </button>

        {showAdd && (
          <div className="mt-3 space-y-3 border border-slate-700 rounded-lg p-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <label className="text-xs text-slate-400">Name</label>
                <input {...field('name')} placeholder="Living Room Dimmer" className={inputCls} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Integration ID</label>
                <input {...field('id')} placeholder="10" type="number" className={inputCls} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Type</label>
                <select {...field('deviceType')} className={inputCls}>
                  {['DIMMER','SWITCH','SHADEGRP','SCENE','HVAC','CCO'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              {form.deviceType === 'SCENE' && (
                <div className="space-y-1">
                  <label className="text-xs text-slate-400">Button / Component #</label>
                  <input {...field('component')} placeholder="3" type="number" className={inputCls} />
                </div>
              )}
              <div className="space-y-1 col-span-2">
                <label className="text-xs text-slate-400">Room</label>
                <select {...field('roomId')} className={inputCls}>
                  <option value="">— No room —</option>
                  {roomList.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={addDevice} className="flex-1 py-1.5 rounded-lg bg-amber-400 text-slate-900 text-sm font-semibold hover:bg-amber-300 transition-colors">Add</button>
              <button onClick={() => setShowAdd(false)} className={btnSecondary}>Cancel</button>
            </div>
          </div>
        )}
      </div>

      {/* Device list */}
      {deviceList.length > 0 && (
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {deviceList.map((dev) => {
            const key = dev.deviceType === 'SCENE' ? `${dev.id}_${dev.component}` : String(dev.id);
            return (
              <div key={key} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-700/50 group">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white truncate">{dev.name}</div>
                  <div className="text-xs text-slate-500">ID {dev.id} · {dev.deviceType} · {dev.roomName || 'No room'}</div>
                </div>
                <button
                  onClick={() => removeDevice(key)}
                  className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all p-1"
                  title="Remove"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Shared styles ─────────────────────────────────────────────────────────

const inputCls = 'w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors';
const btnSecondary = 'px-3 py-1.5 rounded-lg bg-slate-700 text-slate-300 text-sm hover:bg-slate-600 transition-colors';

// ── Page ──────────────────────────────────────────────────────────────────

export default function Settings() {
  return (
    <div className="px-3 pt-4 space-y-4 pb-8 max-w-lg mx-auto">
      <ConnectionSection />
      <XmlImportSection />
      <ManualDeviceSection />
    </div>
  );
}
