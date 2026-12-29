import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import type { Order } from '../types';
import { money, orderStatusLabel } from '../types';
import { useAuth } from '../contexts/AuthContext';

export function OrderCard({ o, showActions = false }: { o: Order; showActions?: boolean }) {
  return (
    <article className="card fade-up">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Link to={`/pedido/${o.id}`} className="text-lg font-black hover:text-brand">
            {o.num} • {o.restaurantName ?? 'Loja'}
          </Link>
          <p className="text-sm text-neutral-500">
            {o.createdAt} • {o.type} • {o.pay} • Total {money(o.total)}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-black text-white ${o.status === 'entregue' || o.status === 'avaliado' ? 'bg-green-600' : o.status === 'recusado' || o.status === 'cancelado' ? 'bg-brand' : 'bg-amber-500'}`}>
          {orderStatusLabel(o.status)}
        </span>
      </div>
      <p className="mt-2">{o.items.map((i) => `${i.name} x${i.qty}`).join(', ')}</p>
      {o.driverName && <p className="text-sm text-neutral-500">🛵 Entregador: {o.driverName}</p>}
      {o.rating ? <p className="font-bold text-amber-500">⭐ {o.rating}/5</p> : null}
      {showActions && <Link to={`/pedido/${o.id}`} className="btn-secondary mt-3 inline-block">Acompanhar →</Link>}
    </article>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    api.getMyOrders()
      .then(setOrders)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">📦 Meus pedidos</h1>
      {!user && <p className="mt-2 text-sm text-neutral-500">Você está navegando como visitante. <Link className="text-brand underline" to="/login">Entre</Link> para ver todos os seus pedidos em qualquer aparelho.</p>}
      {loading && <p className="mt-4">Carregando pedidos...</p>}
      {error && <p className="card mt-4 font-bold text-brand">{error}</p>}
      {!loading && !error && orders.length === 0 && <p className="card mt-4 text-neutral-500">Nenhum pedido ainda. Que tal pedir algo agora?</p>}
      <div className="mt-4 space-y-4">
        {orders.map((o) => <OrderCard key={o.id} o={o} showActions />)}
      </div>
    </main>
  );
}
