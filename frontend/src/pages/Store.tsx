import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import type { Coupon, Order, Product, Restaurant } from '../types';
import { money, orderStatusLabel, type OrderStatus } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BarChart, StatCard } from '../components/Charts';
import Modal from '../components/Modal';

type Tab = 'dashboard' | 'pedidos' | 'cardapio' | 'cupons' | 'config' | 'relatorios';

const NEXT: Record<string, { label: string; to: OrderStatus }[]> = {
  aguardando_loja: [
    { label: 'Aceitar', to: 'aceito' },
    { label: 'Recusar', to: 'recusado' },
  ],
  aceito: [{ label: 'Iniciar preparo', to: 'preparando' }],
  preparando: [{ label: 'Pronto para coleta', to: 'pronto_coleta' }],
  pronto_coleta: [],
  a_caminho: [],
  entregue: [],
};

export default function Store() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [store, setStore] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState({ name: '', price: '', desc: '' });
  const [newCoupon, setNewCoupon] = useState({ code: '', pct: '10' });

  const restaurantId = user?.restaurantId ?? 'r1';

  const load = async () => {
    try {
      const [r, o] = await Promise.all([api.getRestaurant(restaurantId), api.getStoreOrders(restaurantId)]);
      setStore(r);
      setOrders(o);
      setCoupons(await api.getCoupons().catch(() => []));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Erro ao carregar a loja.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  // Polling de pedidos em tempo real (5s)
  useEffect(() => {
    const t = setInterval(() => { api.getStoreOrders(restaurantId).then(setOrders).catch(() => {}); }, 5000);
    return () => clearInterval(t);
  }, [restaurantId]);

  const setStatus = async (id: string, status: OrderStatus) => {
    await api.setOrderStatus(id, status);
    toast(`Pedido → ${orderStatusLabel(status)}`);
    load();
  };

  const toggleProduct = async (p: Product) => {
    const updated = await api.updateProduct(restaurantId, { ...p, active: !p.active });
    setStore((s) => s ? { ...s, products: s.products.map((x) => (x.id === p.id ? updated : x)) } : s);
    toast(updated.active ? `${p.name} ativado ✅` : `${p.name} pausado ⏸️`);
  };

  const saveProduct = async () => {
    if (!editing || !store) return;
    const updated = await api.updateProduct(restaurantId, editing);
    setStore({ ...store, products: store.products.map((x) => (x.id === editing.id ? updated : x)) });
    setEditing(null);
    toast('Produto salvo! ✅');
  };

  const addProduct = async () => {
    if (!newProduct.name.trim() || !Number(newProduct.price)) { toast('Informe nome e preço.', 'error'); return; }
    const p = await api.createProduct(restaurantId, {
      restaurantId, name: newProduct.name.trim(), description: newProduct.desc, price: Number(newProduct.price),
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
      addons: [], stock: 10, active: true,
    });
    setStore((s) => s ? { ...s, products: [...s.products, p] } : s);
    setNewProduct({ name: '', price: '', desc: '' });
    toast('Produto adicionado! 🎉');
  };

  const uploadImage = (file: File, field: 'logo' | 'banner') => {
    const rd = new FileReader();
    rd.onload = async () => {
      const url = String(rd.result);
      const updated = await api.updateRestaurant(restaurantId, { [field]: url } as Partial<Restaurant>);
      setStore(updated);
      toast('Imagem salva! ✅');
    };
    rd.readAsDataURL(file);
  };

  const createCoupon = async () => {
    const code = newCoupon.code.trim().toUpperCase();
    const pct = Number(newCoupon.pct);
    if (!code || !pct) { toast('Informe código e %.', 'error'); return; }
    await api.createCoupon({ code, pct, active: true, restaurantId });
    setCoupons((c) => [...c, { code, pct, active: true, restaurantId }]);
    setNewCoupon({ code: '', pct: '10' });
    toast(`Cupom ${code} criado! 🎟️`);
  };

  if (!user || user.role !== 'loja') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="card">
          <h1 className="text-2xl font-black">🏪 Painel da loja</h1>
          <p className="mt-2 text-neutral-500">Entre com uma conta de estabelecimento para gerenciar sua loja.</p>
          <Link to="/login" className="btn-primary mt-4 block text-center">Entrar como loja</Link>
          <p className="mt-3 text-sm text-neutral-500">Conta demo: loja@exemplo.com / 123456</p>
        </div>
      </main>
    );
  }
  if (loading || !store) return <main className="mx-auto max-w-6xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-red-100 dark:bg-neutral-800" /></main>;

  const today = orders.filter((o) => o.status !== 'cancelado' && o.status !== 'recusado');
  const revenue = today.filter((o) => o.status === 'entregue' || o.status === 'avaliado').reduce((s, o) => s + o.total, 0);
  const pending = orders.filter((o) => o.status === 'aguardando_loja').length;
  const byDay = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label, i) => ({
    label,
    value: orders.filter((o) => (i * 7 + o.num.charCodeAt(3)) % 7 === i).length,
  }));

  const tabs: { key: Tab; label: string }[] = [
    { key: 'dashboard', label: '📊 Dashboard' },
    { key: 'pedidos', label: '📦 Pedidos' },
    { key: 'cardapio', label: '🍽️ Cardápio' },
    { key: 'cupons', label: '🎟️ Cupons' },
    { key: 'config', label: '⚙️ Configurações' },
    { key: 'relatorios', label: '📈 Relatórios' },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">🏪 {store.name}</h1>
          <p className="text-neutral-500">{store.approved ? '✅ Loja aprovada' : '⏳ Aguardando aprovação do Admin'} • Plano {store.plan ?? 'básico'} • Comissão {store.commissionPct ?? 10}%</p>
        </div>
        <button
          className={`rounded-full px-5 py-2.5 font-extrabold text-white shadow ${store.open ? 'bg-green-600' : 'bg-brand'}`}
          onClick={async () => { const u = await api.updateRestaurant(restaurantId, { open: !store.open }); setStore(u); toast(u.open ? 'Loja aberta 🟢' : 'Loja fechada 🔴'); }}
        >
          {store.open ? '🟢 Aberta — fechar loja' : '🔴 Fechada — abrir loja'}
        </button>
      </div>

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`whitespace-nowrap rounded-full border-2 px-4 py-2.5 font-extrabold ${tab === t.key ? 'border-brand bg-brand text-white shadow-brand' : 'border-red-100 bg-white dark:border-neutral-700 dark:bg-neutral-900'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <div className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Pedidos hoje" value={String(today.length)} icon="📦" sub={`${pending} aguardando resposta`} />
            <StatCard title="Vendas entregues" value={money(revenue)} icon="💰" sub="Pedidos concluídos" />
            <StatCard title="Ticket médio" value={money(today.length ? revenue / Math.max(1, today.length) : 0)} icon="🧾" />
            <StatCard title="Produtos ativos" value={String(store.products.filter((p) => p.active).length)} icon="🍽️" sub={`${store.products.length} no cardápio`} />
          </div>
          <div className="card mt-4">
            <h2 className="text-xl font-black">Pedidos por dia (semana)</h2>
            <BarChart data={byDay} />
          </div>
        </div>
      )}

      {tab === 'pedidos' && (
        <div className="mt-4 space-y-4">
          <p className="text-sm font-bold text-neutral-500">Atualiza automaticamente a cada 5 segundos.</p>
          {orders.length === 0 && <p className="card text-neutral-500">Sem pedidos ainda.</p>}
          {orders.map((o) => (
            <div key={o.id} className="card">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <strong className="text-lg">{o.num}</strong> — {o.client} • {o.createdAt}
                  <p className="text-sm text-neutral-500">{o.items.map((i) => `${i.name} x${i.qty}`).join(', ')}</p>
                  <p className="text-sm text-neutral-500">{o.type} • {o.pay} • {o.address || 'Retirada'} • Total {money(o.total)}</p>
                </div>
                <span className="h-fit rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-white">{orderStatusLabel(o.status)}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(NEXT[o.status] ?? []).map((a) => (
                  <button key={a.to} className={a.to === 'recusado' ? 'btn-danger' : 'btn-green'} onClick={() => setStatus(o.id, a.to)}>{a.label}</button>
                ))}
                {o.status === 'aguardando_loja' && o.pay === 'Pix' && (
                  <button className="btn-secondary" onClick={() => { setStatus(o.id, 'aceito'); toast('Pix confirmado pela loja ✅'); }}>Confirmar Pix ✅</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'cardapio' && (
        <div className="mt-4">
          <div className="card">
            <h2 className="text-xl font-black">Produtos do cardápio</h2>
            {store.products.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 border-b-2 border-red-50 py-3 last:border-0 dark:border-neutral-800">
                {p.image && <img src={p.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">{p.name} — {money(p.promoPrice ?? p.price)} {p.promoPrice && <span className="text-xs text-neutral-400 line-through">{money(p.price)}</span>}</p>
                  <p className="text-sm text-neutral-500">Estoque: {p.stock} • {p.active ? '✅ Ativo' : '⏸️ Pausado'} • {p.addons.length} adicionais • {p.sizes?.length ?? 0} tamanhos</p>
                </div>
                <button className="btn-secondary" onClick={() => setEditing({ ...p })}>Editar</button>
                <button className={p.active ? 'btn-danger' : 'btn-green'} onClick={() => toggleProduct(p)}>{p.active ? 'Pausar' : 'Ativar'}</button>
              </div>
            ))}
            <h3 className="mt-5 font-black">Adicionar produto</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <input className="input" placeholder="Nome do produto" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Preço (19.90)" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} />
              <input className="input" placeholder="Descrição" value={newProduct.desc} onChange={(e) => setNewProduct({ ...newProduct, desc: e.target.value })} />
            </div>
            <button className="btn-primary mt-3" onClick={addProduct}>Adicionar produto</button>
          </div>
        </div>
      )}

      {tab === 'cupons' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Cupons da loja</h2>
          {coupons.filter((c) => !c.global).map((c) => (
            <p key={c.code} className="mt-2 font-bold">{c.code} — {c.pct}% OFF {c.active ? '✅' : '⏸️'}</p>
          ))}
          {coupons.filter((c) => !c.global).length === 0 && <p className="mt-2 text-neutral-500">Nenhum cupom próprio. O cupom global BEMVINDO10 (10%) vale para todas as lojas.</p>}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <input className="input" placeholder="Código (ex.: SMASH20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} />
            <input className="input" type="number" placeholder="% de desconto" value={newCoupon.pct} onChange={(e) => setNewCoupon({ ...newCoupon, pct: e.target.value })} />
            <button className="btn-primary" onClick={createCoupon}>Criar cupom</button>
          </div>
        </div>
      )}

      {tab === 'config' && (
        <div className="card mt-4 space-y-4">
          <h2 className="text-xl font-black">Logo, banner e dados da loja</h2>
          <div>
            <label className="label">Logo (foto própria)</label>
            <input type="file" accept="image/*" className="input" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f, 'logo'); }} />
          </div>
          <div>
            <label className="label">Banner / capa (foto própria)</label>
            <input type="file" accept="image/*" className="input" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f, 'banner'); }} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="store-name">Nome da loja</label>
              <input id="store-name" className="input" value={store.name} onChange={(e) => setStore({ ...store, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="store-pix">Chave Pix da loja</label>
              <input id="store-pix" className="input" value={store.pix} onChange={(e) => setStore({ ...store, pix: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="store-fee">Taxa de entrega (R$)</label>
              <input id="store-fee" type="number" step="0.5" className="input" value={store.fee} onChange={(e) => setStore({ ...store, fee: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label" htmlFor="store-min">Pedido mínimo (R$)</label>
              <input id="store-min" type="number" step="1" className="input" value={store.minOrder} onChange={(e) => setStore({ ...store, minOrder: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="store-desc">Descrição</label>
            <textarea id="store-desc" className="input" rows={2} value={store.description} onChange={(e) => setStore({ ...store, description: e.target.value })} />
          </div>
          <button className="btn-primary" onClick={async () => { const u = await api.updateRestaurant(restaurantId, store); setStore(u); toast('Loja atualizada! ✅'); }}>Salvar dados da loja</button>

          <h3 className="pt-4 text-lg font-black">Horários de funcionamento</h3>
          <p className="text-sm text-neutral-500">Segunda a domingo, 11h às 23h (padrão). Para horários por dia, fale com o suporte no painel Admin.</p>
          <h3 className="text-lg font-black">Funcionários</h3>
          <p className="text-sm text-neutral-500">Gerencie quem atende os pedidos da loja. No modo demonstração, a equipe é só você. O cadastro de funcionários com papéis (atendente, cozinha) é feito pela API do backend.</p>
        </div>
      )}

      {tab === 'relatorios' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Relatórios</h2>
          <p className="text-neutral-500">Pedidos: {orders.length} • Faturamento entregue: {money(revenue)} • Comissão estimada ({store.commissionPct ?? 10}%): {money(revenue * ((store.commissionPct ?? 10) / 100))}</p>
          <button
            className="btn-secondary mt-4"
            onClick={() => {
              const rows = [['Número', 'Data', 'Cliente', 'Total', 'Status', 'Pagamento'], ...orders.map((o) => [o.num, o.createdAt, o.client, o.total.toFixed(2), orderStatusLabel(o.status), o.pay])];
              const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
              const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `relatorio-${store.name.replace(/\s+/g, '-')}.csv`;
              a.click();
              URL.revokeObjectURL(a.href);
              toast('Relatório CSV baixado! 📥');
            }}
          >
            📥 Exportar pedidos (CSV)
          </button>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `Editar — ${editing.name}` : ''}>
        {editing && (
          <div className="space-y-3">
            <div>
              <label className="label">Nome</label>
              <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Preço (R$)</label>
                <input className="input" type="number" step="0.01" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Preço promocional (R$, opcional)</label>
                <input className="input" type="number" step="0.01" value={editing.promoPrice ?? ''} onChange={(e) => setEditing({ ...editing, promoPrice: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div>
                <label className="label">Estoque</label>
                <input className="input" type="number" value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Foto (URL)</label>
                <input className="input" value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Descrição</label>
              <textarea className="input" rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div>
              <label className="label">Adicionais (um por linha: Nome — preço)</label>
              <textarea
                className="input"
                rows={3}
                value={editing.addons.map((a) => `${a.name} — ${a.price}`).join('\n')}
                onChange={(e) => {
                  const addons = e.target.value.split('\n').filter(Boolean).map((line) => {
                    const [name, price] = line.split('—');
                    return { name: (name ?? '').trim(), price: Number((price ?? '0').replace(',', '.')) || 0 };
                  });
                  setEditing({ ...editing, addons });
                }}
              />
            </div>
            <button className="btn-primary w-full" onClick={saveProduct}>Salvar produto</button>
          </div>
        )}
      </Modal>
    </main>
  );
}
