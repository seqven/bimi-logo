import { useLutronStore } from './store/useLutronStore';
import Nav from './components/Nav';
import ConnectionBadge from './components/ConnectionBadge';
import Rooms from './pages/Rooms';
import Devices from './pages/Devices';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';

export default function App() {
  const activeTab = useLutronStore((s) => s.activeTab);

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      <header className="sticky top-0 z-20 bg-slate-800/90 backdrop-blur border-b border-slate-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <svg className="w-5 h-5 text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.347.347a3.5 3.5 0 006.05 3.5H6.5a3.5 3.5 0 006.05-3.5l-.347-.347z"
            />
          </svg>
          <span className="font-semibold text-base tracking-tight">Homeworks QS</span>
        </div>
        <ConnectionBadge />
      </header>

      <main className="flex-1 overflow-auto pb-20">
        {activeTab === 'rooms'     && <Rooms />}
        {activeTab === 'devices'   && <Devices />}
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'settings'  && <Settings />}
      </main>

      <Nav />
    </div>
  );
}
