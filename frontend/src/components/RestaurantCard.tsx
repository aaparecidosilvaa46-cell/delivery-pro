import { Link } from 'react-router-dom';
import { initials, money, type Restaurant } from '../types';

export function LogoBadge({ r, size = 'md' }: { r: Pick<Restaurant, 'name' | 'logo' | 'color'>; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-24 w-24 text-3xl' : size === 'sm' ? 'h-10 w-10 text-sm' : 'h-16 w-16 text-xl';
  if (r.logo) {
    return <img src={r.logo} alt={`Logo de ${r.name}`} className={`${cls} shrink-0 rounded-full border-4 border-white object-cover shadow-lg`} />;
  }
  return (
    <div className={`${cls} grid shrink-0 place-items-center rounded-full border-4 border-white font-black text-white shadow-lg`} style={{ background: r.color || '#EA1D2C' }}>
      {initials(r.name)}
    </div>
  );
}

export default function RestaurantCard({ r, isFav, onToggleFav }: { r: Restaurant; isFav: boolean; onToggleFav: (id: string) => void }) {
  return (
    <article className="fade-up overflow-hidden rounded-3xl border-2 border-red-100 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-brand dark:border-neutral-800 dark:bg-neutral-900">
      <Link to={`/restaurante/${r.id}`} className="block">
        <div
          className="relative flex h-36 items-end bg-gradient-to-r from-brand to-brand-orange bg-cover bg-center p-3"
          style={r.banner ? { backgroundImage: `url(${r.banner})` } : undefined}
        >
          <span className={`rounded-full px-3 py-1 text-xs font-black text-white shadow ${r.open ? 'bg-green-600' : 'bg-brand'}`}>
            {r.open ? '🟢 Aberto' : '🔴 Fechado'}
          </span>
          <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs font-bold text-white">
            ⭐ {r.rating.toFixed(1)} ({r.reviews})
          </span>
        </div>
        <div className="flex items-center gap-3 p-4">
          <LogoBadge r={r} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-black">{r.name}</h3>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {r.category} • Taxa {money(r.fee)} • mín. {money(r.minOrder)}
            </p>
            <p className="truncate text-sm text-neutral-500 dark:text-neutral-400">{r.description}</p>
            <p className="text-xs font-bold text-neutral-400">⏱ {r.etaMin}–{r.etaMax} min</p>
          </div>
          <button
            type="button"
            aria-label={isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            onClick={(e) => { e.preventDefault(); onToggleFav(r.id); }}
            className="shrink-0 rounded-full border-2 border-red-100 px-3 py-2 text-lg dark:border-neutral-700"
          >
            {isFav ? '❤️' : '🤍'}
          </button>
        </div>
      </Link>
    </article>
  );
}
