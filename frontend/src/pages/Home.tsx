import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import type { Banner, Restaurant } from '../types';
import RestaurantCard from '../components/RestaurantCard';
import { useFavorites } from '../hooks/useFavorites';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function Home() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toggle, has } = useFavorites();
  const { apiDown } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    let alive = true;
    Promise.all([api.getRestaurants(), api.getCategories(), api.getBanners()])
      .then(([r, c, b]) => {
        if (!alive) return;
        setRestaurants(r);
        setCategories(c);
        setBanners(b.filter((x) => x.active));
      })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurants.filter(
      (r) =>
        r.approved &&
        (!cat || r.category === cat) &&
        (!q || r.name.toLowerCase().includes(q) || r.products.some((p) => p.name.toLowerCase().includes(q))),
    );
  }, [restaurants, query, cat]);

  // Busca inteligente: sugestões de pratos enquanto digita
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const out: { restaurantId: string; name: string; price: number }[] = [];
    for (const r of restaurants) {
      for (const p of r.products) {
        if (p.name.toLowerCase().includes(q) && out.length < 6) out.push({ restaurantId: r.id, name: p.name, price: p.price });
      }
    }
    return out;
  }, [query, restaurants]);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <section className="fade-up mt-4 rounded-[22px] bg-gradient-to-r from-brand-dark via-brand to-brand-orange px-6 py-8 text-white shadow-brand sm:px-10 sm:py-10">
        <h1 className="text-4xl font-black tracking-tight drop-shadow sm:text-5xl">Fome? A gente resolve. 🔥</h1>
        <p className="mt-2 text-lg font-bold">Lanches, pizzas, marmitas e mais — com entrega rápida e Pix.</p>
        <div className="relative mt-5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar restaurante ou prato..."
            aria-label="Buscar restaurante ou prato"
            className="w-full rounded-full border-0 px-5 py-4 text-base text-neutral-900 shadow-lg focus:outline-none focus:ring-4 focus:ring-amber-400"
          />
          {suggestions.length > 0 && (
            <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl bg-white text-neutral-900 shadow-2xl">
              {suggestions.map((s) => (
                <li key={s.name}>
                  <Link to={`/restaurante/${s.restaurantId}`} className="flex justify-between px-4 py-3 font-bold hover:bg-red-50">
                    <span>🍽️ {s.name}</span>
                    <span className="text-brand">R$ {s.price.toFixed(2).replace('.', ',')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/demo" className="rounded-full bg-white/20 px-4 py-2 font-extrabold text-white ring-2 ring-white/60 hover:bg-white/30">▶ Ver demonstração</Link>
          <Link to="/precos" className="rounded-full bg-neutral-900 px-4 py-2 font-extrabold text-white hover:brightness-125">💰 Planos para lojas</Link>
        </div>
      </section>

      {apiDown && (
        <div className="mt-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          ⚠️ Não conseguimos falar com o servidor agora — você está vendo o <strong>modo demonstração</strong> com dados de exemplo.
          Nenhum pedido feito aqui é real. <Link className="underline" to="/demo">Ver contas demo</Link>
        </div>
      )}
      {error && !apiDown && <p className="mt-4 rounded-2xl bg-red-50 p-4 font-bold text-brand">{error}</p>}

      {banners.map((b) => (
        <div key={b.id} className="mt-4 rounded-2xl bg-gradient-to-r from-brand to-brand-orange p-4 font-extrabold text-white shadow-brand">
          {b.title}
        </div>
      ))}

      <h2 className="mt-8 text-2xl font-black">Categorias</h2>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setCat('')} className={`whitespace-nowrap rounded-full border-2 px-4 py-2.5 font-extrabold ${!cat ? 'border-brand bg-brand text-white shadow-brand' : 'border-red-100 bg-white dark:border-neutral-700 dark:bg-neutral-900'}`}>Todas</button>
        {categories.map((c) => (
          <button key={c} onClick={() => setCat(cat === c ? '' : c)} className={`whitespace-nowrap rounded-full border-2 px-4 py-2.5 font-extrabold ${cat === c ? 'border-brand bg-brand text-white shadow-brand' : 'border-red-100 bg-white dark:border-neutral-700 dark:bg-neutral-900'}`}>
            {c}
          </button>
        ))}
      </div>

      <h2 className="mt-8 text-2xl font-black">Restaurantes {filtered.length > 0 && <span className="text-base font-bold text-neutral-400">({filtered.length})</span>}</h2>
      {loading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-3xl bg-red-100 dark:bg-neutral-800" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-4 text-neutral-500">Nenhum restaurante encontrado. Tente outra busca ou categoria.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {filtered.map((r) => (
            <RestaurantCard key={r.id} r={r} isFav={has(r.id)} onToggleFav={(id) => { toggle(id); toast(has(id) ? 'Removido dos favoritos' : 'Adicionado aos favoritos ❤️'); }} />
          ))}
        </div>
      )}
    </main>
  );
}
