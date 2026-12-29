import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import type { Restaurant } from '../types';
import { money } from '../types';
import { LogoBadge } from '../components/RestaurantCard';
import ProductCard from '../components/ProductCard';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../contexts/ToastContext';

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toggle, has } = useFavorites();
  const { toast } = useToast();

  useEffect(() => {
    if (!id) return;
    api.getRestaurant(id)
      .then(setR)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <main className="mx-auto max-w-4xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-red-100 dark:bg-neutral-800" /></main>;
  if (error || !r) return <main className="mx-auto max-w-4xl px-4 py-10"><p className="card font-bold text-brand">{error || 'Restaurante não encontrado.'}</p><Link to="/" className="btn-secondary mt-4 inline-block">← Voltar</Link></main>;

  const active = r.products.filter((p) => p.active);
  return (
    <main className="mx-auto max-w-4xl px-4 pb-24">
      <Link to="/" className="btn-secondary mt-4 inline-block">← Voltar</Link>
      <div
        className="mt-3 h-44 rounded-3xl bg-gradient-to-r from-brand to-brand-orange bg-cover bg-center shadow-brand"
        style={r.banner ? { backgroundImage: `url(${r.banner})` } : undefined}
      />
      <div className="-mt-10 flex flex-wrap items-center gap-4 px-2">
        <LogoBadge r={r} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-black">{r.name}</h1>
          <p className="text-neutral-500 dark:text-neutral-400">
            {r.category} • Pix: {r.pix || '—'} • Taxa {money(r.fee)} • mín. {money(r.minOrder)}
          </p>
          <p className="text-sm font-bold">
            ⭐ {r.rating.toFixed(1)} ({r.reviews} avaliações) • ⏱ {r.etaMin}–{r.etaMax} min •{' '}
            <span className={r.open ? 'text-green-600' : 'text-brand'}>{r.open ? '🟢 Aberto' : '🔴 Fechado'}</span>
          </p>
        </div>
        <button className="btn-secondary" onClick={() => { toggle(r.id); toast(has(r.id) ? 'Removido dos favoritos' : 'Adicionado aos favoritos ❤️'); }}>
          {has(r.id) ? '❤️ Favoritado' : '🤍 Favoritar'}
        </button>
      </div>
      <p className="mt-4 text-neutral-600 dark:text-neutral-300">{r.description}</p>

      <h2 className="mt-8 text-2xl font-black">Cardápio</h2>
      <div className="card mt-3">
        {active.length === 0 ? (
          <p className="text-neutral-500">Sem produtos ativos no momento.</p>
        ) : (
          active.map((p) => <ProductCard key={p.id} product={p} restaurantId={r.id} />)
        )}
      </div>
      <Link to="/sacola" className="btn-primary mt-6 block text-center">🛍️ Ver sacola e finalizar</Link>
    </main>
  );
}
