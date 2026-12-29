// Gráficos simples em SVG/CSS (sem dependência externa).
export function BarChart({ data, height = 160 }: { data: { label: string; value: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-xs font-extrabold">{d.value}</span>
          <div
            className="w-full rounded-t-lg bg-gradient-to-t from-brand-dark via-brand to-brand-orange transition-all"
            style={{ height: `${Math.max(6, (d.value / max) * (height - 40))}px` }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="text-[11px] font-bold text-neutral-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({ pct, label, color = '#EA1D2C' }: { pct: number; label: string; color?: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const off = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <div className="flex items-center gap-3">
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r={r} fill="none" stroke="#f3f4f6" strokeWidth="10" />
        <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="10" strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round" transform="rotate(-90 42 42)" />
        <text x="42" y="47" textAnchor="middle" fontSize="16" fontWeight="800" fill="currentColor">{pct}%</text>
      </svg>
      <span className="text-sm font-bold">{label}</span>
    </div>
  );
}

export function StatCard({ title, value, icon, sub }: { title: string; value: string; icon: string; sub?: string }) {
  return (
    <div className="card fade-up">
      <p className="text-3xl">{icon}</p>
      <p className="mt-1 text-3xl font-black tracking-tight">{value}</p>
      <p className="font-extrabold text-neutral-600 dark:text-neutral-300">{title}</p>
      {sub && <p className="text-sm text-neutral-500">{sub}</p>}
    </div>
  );
}
