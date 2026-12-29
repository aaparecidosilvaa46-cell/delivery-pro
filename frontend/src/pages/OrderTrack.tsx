import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import type { Order } from '../types';
import { money, orderStatusLabel } from '../types';
import OrderTimeline from '../components/OrderTimeline';
import { useToast } from '../contexts/ToastContext';

export default function OrderTrack() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [rated, setRated] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const o = await api.getOrder(id);
      setOrder(o);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar o pedido.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Polling a cada 5s para acompanhar o pedido
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const rate = async () => {
    if (!id) return;
    try {
      await api.rateOrder(id, rating);
      setRated(true);
      toast('Obrigado pela avaliação! ⭐');
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível avaliar.', 'error');
    }
  };

  if (loading) return <main className="mx-auto max-w-3xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-red-100 dark:bg-neutral-800" /></main>;
  if (error || !order) return <main className="mx-auto max-w-3xl px-4 py-10"><p className="card font-bold text-brand">{error || 'Pedido não encontrado.'}</p><Link to="/pedidos" className="btn-secondary mt-4 inline-block">← Meus pedidos</Link></main>;

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24">
      <Link to="/pedidos" className="btn-secondary mt-4 inline-block">← Meus pedidos</Link>
      <div className="card mt-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black">{order.num} • {order.restaurantName}</h1>
            <p className="text-sm text-neutral-500">{order.createdAt} • {order.type} • {order.pay}</p>
            <p className="text-sm text-neutral-500">Endereço: {order.address || 'Retirada no local'}</p>
          </div>
          <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-white">{orderStatusLabel(order.status)}</span>
        </div>
        <p className="mt-3 font-bold">Itens: {order.items.map((i) => `${i.name} x${i.qty}`).join(', ')}</p>
        <p className="mt-1 text-lg font-black">Total: <span className="text-brand">{money(order.total)}</span></p>
        {order.driverName && <p className="mt-1 text-sm">🛵 Entregador: <strong>{order.driverName}</strong></p>}
      </div>

      <div className="card mt-4">
        <h2 className="mb-4 text-xl font-black">Acompanhamento <span className="text-xs font-bold text-neutral-400">(atualiza a cada 5s)</span></h2>
        <OrderTimeline status={order.status} />
      </div>

      {(order.status === 'entregue' && !order.rating && !rated) && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Avalie seu pedido ⭐</h2>
          <div className="mt-3 flex gap-2">
            {[1, 2, 3, 4, 5].map((v) => (
              <button key={v} onClick={() => setRating(v)} aria-label={`${v} estrelas`} className={`rounded-2xl border-2 px-4 py-3 text-2xl ${rating >= v ? 'border-amber-400 bg-amber-50' : 'border-red-100 dark:border-neutral-700'}`}>
                ⭐
              </button>
            ))}
          </div>
          <button className="btn-primary mt-4" onClick={rate}>Enviar avaliação ({rating}/5)</button>
        </div>
      )}
      {(order.rating || rated) && <p className="card mt-4 font-bold text-amber-500">⭐ Você avaliou este pedido com {order.rating ?? rating}/5. Obrigado!</p>}
    </main>
  );
}
