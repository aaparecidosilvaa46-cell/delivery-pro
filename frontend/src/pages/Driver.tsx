import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import type { Order } from '../types';
import { money, orderStatusLabel } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { StatCard } from '../components/Charts';

export default function Driver() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [online, setOnline] = useState(false);
  const [offers, setOffers] = useState<Order[]>([]);
  const [mine, setMine] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [o, m] = await Promise.all([api.getOffers(), api.getDriverOrders()]);
      setOffers(o);
      setMine(m);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Erro ao carregar ofertas.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => {
    const t = setInterval(() => { if (online) api.getOffers().then(setOffers).catch(() => {}); }, 5000);
    return () => clearInterval(t);
  }, [online]);

  const toggleOnline = async () => {
    const next = !online;
    await api.setDriverOnline(next);
    setOnline(next);
    toast(next ? '🟢 Você está online e recebendo ofertas!' : '🔴 Você ficou offline.');
    if (next) load();
  };

  const accept = async (id: string) => {
    await api.acceptOffer(id);
    toast('Entrega aceita! Vá até a loja para coletar. 🛵');
    load();
  };

  const delivered = async (id: string) => {
    await api.setOrderStatus(id, 'entregue');
    toast('Entrega concluída! Ganhos atualizados. ✅');
    load();
  };

  if (!user || user.role !== 'entregador') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="card">
          <h1 className="text-2xl font-black">🛵 Painel do Entregador</h1>
          <p className="mt-2 text-neutral-500">Este painel recebe os pedidos do Delivery Pro. Entre com sua conta de entregador.</p>
          <Link to="/login" className="btn-primary mt-4 block text-center">Entrar como entregador</Link>
          <p className="mt-3 text-sm text-neutral-500">Conta demo: entregador@exemplo.com / 123456</p>
        </div>
      </main>
    );
  }

  const earnings = mine.filter((o) => o.status === 'entregue' || o.status === 'avaliado').length * 5;
  const active = mine.filter((o) => o.status === 'a_caminho');

  return (
    <main className="mx-auto max-w-4xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">🛵 Painel do Entregador</h1>
      <div className="card mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xl font-black">{user.name}</p>
            <p className="text-neutral-500">{user.vehicle ?? 'Moto'} {user.plate} • Pix {user.pix || '—'} • {user.approved === false ? '⏳ Aguardando aprovação do Admin' : '✅ Aprovado'}</p>
          </div>
          <button
            className={`rounded-full px-6 py-3 font-extrabold text-white shadow ${online ? 'bg-green-600' : 'bg-brand'}`}
            onClick={toggleOnline}
            disabled={user.approved === false}
          >
            {online ? '🟢 Online — recebendo ofertas' : '🔴 Offline — ligar'}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <StatCard title="Ganhos (R$ 5/entrega)" value={money(earnings)} icon="💰" sub={`${mine.filter((o) => o.status === 'entregue' || o.status === 'avaliado').length} entregas concluídas`} />
        <StatCard title="Em andamento" value={String(active.length)} icon="🛵" />
        <StatCard title="Avaliação média" value="⭐ 4,9" icon="⭐" sub="Baseada nas avaliações dos clientes" />
      </div>

      <h2 className="mt-8 text-2xl font-black">Ofertas abertas</h2>
      {loading && <p className="mt-2">Carregando ofertas...</p>}
      {!online && <p className="card mt-3 text-neutral-500">Fique online para receber ofertas de entrega.</p>}
      {online && offers.length === 0 && <p className="card mt-3 text-neutral-500">Sem ofertas no momento. Novas ofertas aparecem aqui automaticamente.</p>}
      <div className="mt-3 space-y-3">
        {online && offers.map((o) => (
          <div key={o.id} className="card">
            <strong className="text-lg">{o.num} • {o.restaurantName}</strong>
            <p className="text-sm text-neutral-500">{o.address || 'Retirada no local'} • Total {money(o.total)} • {o.pay}</p>
            <p className="text-sm">{o.items.map((i) => `${i.name} x${i.qty}`).join(', ')}</p>
            <button className="btn-green mt-3" onClick={() => accept(o.id)}>Aceitar entrega</button>
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-2xl font-black">Minhas entregas</h2>
      <div className="mt-3 space-y-3">
        {mine.length === 0 && <p className="card text-neutral-500">Nenhuma entrega ainda.</p>}
        {mine.map((o) => (
          <div key={o.id} className="card">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <strong className="text-lg">{o.num} • {o.restaurantName}</strong>
                <p className="text-sm text-neutral-500">{o.address || 'Retirada no local'} • {money(o.total)}</p>
              </div>
              <span className="h-fit rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-white">{orderStatusLabel(o.status)}</span>
            </div>
            {o.status === 'a_caminho' && (
              <button className="btn-green mt-3" onClick={() => delivered(o.id)}>Entregue ✅</button>
            )}
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-2xl font-black">Histórico e avaliações</h2>
      <div className="card mt-3">
        {mine.filter((o) => o.status === 'entregue' || o.status === 'avaliado').map((o) => (
          <p key={o.id} className="border-b border-red-50 py-2 last:border-0 dark:border-neutral-800">
            {o.num} — {money(o.total)} — {o.rating ? `⭐ ${o.rating}/5` : 'sem avaliação'} — {o.createdAt}
          </p>
        ))}
        {mine.filter((o) => o.status === 'entregue' || o.status === 'avaliado').length === 0 && (
          <p className="text-neutral-500">Nenhuma entrega concluída ainda.</p>
        )}
      </div>
    </main>
  );
}
