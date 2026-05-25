import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useLutronStore = create(
  persist(
    (set) => ({
      wsStatus: 'disconnected',
      lutronStatus: 'disconnected',
      lutronError: null,

      connection: { host: '', port: 23, username: 'lutron', password: 'integration' },
      rooms: {},
      devices: {},
      state: {},

      favorites: [],
      activeTab: 'rooms',

      setWsStatus: (wsStatus) => set({ wsStatus }),

      setLutronStatus: (status, error = null) =>
        set({ lutronStatus: status, lutronError: error }),

      setConfig: ({ rooms, devices, connection }) =>
        set((s) => ({
          rooms: rooms ?? s.rooms,
          devices: devices ?? s.devices,
          connection: connection ?? s.connection,
        })),

      applyState: (incoming) =>
        set((s) => ({ state: { ...s.state, ...incoming } })),

      applyUpdate: (msg) =>
        set((s) => {
          const next = { ...s.state };
          if (msg.type === 'OUTPUT' && msg.action === 1 && msg.level != null) {
            next[msg.id] = { ...next[msg.id], level: msg.level };
          } else if (msg.type === 'SHADEGRP' && msg.action === 1 && msg.level != null) {
            next[msg.id] = { ...next[msg.id], level: msg.level };
          } else if (msg.type === 'HVAC') {
            const hvac = { ...(next[msg.id]?.hvac ?? {}) };
            const map = { 1: 'heatSetpoint', 2: 'coolSetpoint', 3: 'mode', 4: 'fan', 14: 'currentTemp' };
            const k = map[msg.action];
            if (k) hvac[k] = msg.values?.[0];
            next[msg.id] = { ...next[msg.id], hvac };
          }
          return { state: next };
        }),

      setLocalLevel: (id, level) =>
        set((s) => ({ state: { ...s.state, [id]: { ...s.state[id], level } } })),

      toggleFavorite: (deviceId) =>
        set((s) => {
          const id = String(deviceId);
          const favs = s.favorites;
          return {
            favorites: favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id],
          };
        }),

      setActiveTab: (tab) => set({ activeTab: tab }),
    }),
    {
      name: 'lutron-ui',
      partialize: (s) => ({ favorites: s.favorites, activeTab: s.activeTab }),
    },
  ),
);
