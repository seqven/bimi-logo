import { useLutronStore } from '../store/useLutronStore';

const STATUS_STYLES = {
  connected:    'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  connecting:   'bg-amber-500/20 text-amber-400 border-amber-500/30',
  disconnected: 'bg-slate-600/30 text-slate-400 border-slate-600/30',
  error:        'bg-red-500/20 text-red-400 border-red-500/30',
};

const DOT_STYLES = {
  connected:    'bg-emerald-400',
  connecting:   'bg-amber-400 animate-pulse',
  disconnected: 'bg-slate-500',
  error:        'bg-red-400',
};

export default function ConnectionBadge() {
  const lutronStatus = useLutronStore((s) => s.lutronStatus);
  const wsStatus     = useLutronStore((s) => s.wsStatus);

  const status = wsStatus !== 'connected' ? wsStatus : lutronStatus;
  const label  = {
    connected:    'Connected',
    connecting:   'Connecting…',
    disconnected: 'Disconnected',
    error:        'Error',
  }[status] ?? status;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_STYLES[status] ?? STATUS_STYLES.disconnected}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[status] ?? DOT_STYLES.disconnected}`} />
      {label}
    </span>
  );
}
