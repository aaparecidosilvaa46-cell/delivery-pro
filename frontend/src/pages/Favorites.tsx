import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import type { Restaurant } from '../types';
import RestaurantCard from '../components/RestaurantCard';
import { useFavorites } from '../hooks/useFavorites';

export default function Favorites() {
  const { list, toggle, has } = useFavorites();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getRestaurants().then(setRestaurants).catch(() => setRestaurants([])).finally(() => setLoading(false));
  }, []);

  const favs = restaurants.filter((r) => list.includes(r.id));

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">❤️ Favoritos</h1>
      {loading && <p className="mt-4">Carregando...</p>}
      {!loading && favs.length === 0 && (
        <div className="card mt-4">
          <p className="text-neutral-500">Sem favoritos ainda. Toque no 🤍 de um restaurante para guardar aqui.</p>
          <Link to="/" className="btn-primary mt-4 inline-block">Buscar restaurantes</Link>
        </div>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {favs.map((r) => <RestaurantCard key={r.id} r={r} isFav={has(r.id)} onToggleFav={toggle} />)}
      </div>
    </main>
  );
}
