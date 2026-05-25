const FADES = [
  { label: 'Instant', value: '' },
  { label: '1 s',    value: '00:01' },
  { label: '5 s',    value: '00:05' },
  { label: '15 s',   value: '00:15' },
  { label: '30 s',   value: '00:30' },
  { label: '1 min',  value: '01:00' },
  { label: '2 min',  value: '02:00' },
];

export default function FadeSelector({ value, onChange }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-slate-400 shrink-0">Fade</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-slate-700 border border-slate-600 text-xs text-white rounded px-1.5 py-0.5 focus:outline-none focus:border-amber-500"
      >
        {FADES.map((f) => (
          <option key={f.value} value={f.value}>{f.label}</option>
        ))}
      </select>
    </div>
  );
}
