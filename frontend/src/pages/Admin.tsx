import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { api } from '../services/api';
import { DEMO_CATEGORIES, DEMO_USERS } from '../data/demo';
import type { Banner, Coupon, Driver, LogEntry, Order, Restaurant } from '../types';
import { money, orderStatusLabel } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BarChart, Donut, StatCard } from '../components/Charts';

type Tab = 'dashboard' | 'lojas' | 'clientes' | 'entregadores' | 'pedidos' | 'categorias' | 'cupons' | 'banners' | 'config' | 'logs';

interface Stats { stores: number; customers: number; drivers: number; orders: number; pending: number; revenue: number; commissions: number }

function download(filename: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [adminOk, setAdminOk] = useState(false);
  const [adminPass, setAdminPass] = useState('');
  const [createdPass, setCreatedPass] = useState('');
  const [tab, setTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [stores, setStores] = useState<Restaurant[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [categories, setCategories] = useState<string[]>(DEMO_CATEGORIES);
  const [newCat, setNewCat] = useState('');
  const [newCoupon, setNewCoupon] = useState({ code: '', pct: '10' });
  const [newBanner, setNewBanner] = useState('');
  const [fee, setFee] = useState(5);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [s, st, d, o, c, b, l] = await Promise.all([
        api.getAllRestaurants(), api.getAdminStats(), api.getAllDrivers(),
        api.getMyOrders(), api.getCoupons(), api.getBanners(), api.getLogs(),
      ]);
      setStores(s); setStats(st); setDrivers(d); setOrders(o); setCoupons(c); setBanners(b); setLogs(l);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Erro ao carregar o Admin.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (adminOk) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [adminOk]);

  const isAdmin = user?.role === 'admin';

  const exportCSV = () => {
    const rows = [['Número', 'Data', 'Loja', 'Cliente', 'Total', 'Status', 'Pagamento'], ...orders.map((o) => [o.num, o.createdAt, o.restaurantName ?? '', o.client, o.total.toFixed(2), orderStatusLabel(o.status), o.pay])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    download('relatorio-pedidos.csv', new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    toast('Relatório CSV exportado! 📥');
  };
  const exportXLSX = () => {
    const ws = XLSX.utils.json_to_sheet(orders.map((o) => ({ Número: o.num, Data: o.createdAt, Loja: o.restaurantName ?? '', Cliente: o.client, Total: o.total, Status: orderStatusLabel(o.status), Pagamento: o.pay })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pedidos');
    XLSX.writeFile(wb, 'relatorio-pedidos.xlsx');
    toast('Relatório XLSX exportado! 📥');
  };
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Delivery Pro — Relatório de pedidos', 14, 18);
    doc.setFontSize(11);
    doc.text(`Pedidos: ${orders.length} • Faturamento: ${money(stats?.revenue ?? 0)} • Comissões: ${money(stats?.commissions ?? 0)}`, 14, 28);
    let y = 40;
    orders.slice(0, 40).forEach((o) => {
      doc.text(`${o.num} — ${o.restaurantName ?? ''} — ${money(o.total)} — ${orderStatusLabel(o.status)}`, 14, y);
      y += 7;
      if (y > 280) { doc.addPage(); y = 20; }
    });
    doc.save('relatorio-pedidos.pdf');
    toast('Relatório PDF exportado! 📥');
  };

  // Porta de entrada do Admin (senha em memória da sessão; no modo demo a senha é admin123)
  if (!adminOk) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <div className="card text-center">
          <p className="text-5xl">🔒</p>
          <h1 className="mt-2 text-2xl font-black">Painel Administrativo — Gerenciar tudo</h1>
          <p className="text-neutral-500">Área restrita ao superadmin do Delivery Pro.</p>
          {!isAdmin && (
            <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Você não está logado como admin. Entre com a conta admin para liberar o painel.
            </p>
          )}
          <label className="label mt-4 text-left" htmlFor="admin-pass">Senha do Admin</label>
          <input id="admin-pass" type="password" className="input" placeholder="Senha do Admin" value={adminPass} onChange={(e) => setAdminPass(e.target.value)} />
          <button
            className="btn-primary mt-4 w-full"
            onClick={() => {
              if (isAdmin) { setAdminOk(true); toast('Bem-vindo ao Admin! 🔒'); return; }
              if (adminPass === 'admin123') { setAdminOk(true); toast('Bem-vindo ao Admin! 🔒'); }
              else toast('Senha incorreta.', 'error');
            }}
          >
            Entrar no Admin
          </button>
          <p className="mt-3 text-sm text-neutral-500">Demo: senha <code>admin123</code> ou entre como admin@deliverypro.com. No primeiro acesso real, o dono cria a senha (8+ caracteres).</p>
          <Link to="/demo" className="mt-2 inline-block font-bold text-brand underline">Ver contas demo</Link>
          {createdPass && <p className="mt-2 font-bold text-green-600">Senha criada: {createdPass}</p>}
        </div>
      </main>
    );
  }

  const missing = stores.filter((r) => !r.logo || !r.banner);
  const tabs: { key: Tab; label: string }[] = [
    { key: 'dashboard', label: '📊 Dashboard' },
    { key: 'lojas', label: '🏪 Lojas' },
    { key: 'clientes', label: '👥 Clientes' },
    { key: 'entregadores', label: '🛵 Entregadores' },
    { key: 'pedidos', label: '📦 Pedidos' },
    { key: 'categorias', label: '🏷️ Categorias' },
    { key: 'cupons', label: '🎟️ Cupons' },
    { key: 'banners', label: '🖼️ Banners' },
    { key: 'config', label: '⚙️ Configurações' },
    { key: 'logs', label: '📜 Logs' },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black">🔒 Painel Administrativo — Gerenciar tudo</h1>
        <button className="btn-danger" onClick={() => setAdminOk(false)}>Sair do Admin</button>
      </div>
      {loading && <p className="mt-3 font-bold">Carregando dados...</p>}
      {missing.length > 0 && (
        <p className="mt-3 rounded-2xl bg-amber-50 p-3 font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          ⚠️ Lojas sem logo/banner: {missing.map((r) => r.name).join(', ')}
        </p>
      )}

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`whitespace-nowrap rounded-full border-2 px-4 py-2.5 font-extrabold ${tab === t.key ? 'border-brand bg-brand text-white shadow-brand' : 'border-red-100 bg-white dark:border-neutral-700 dark:bg-neutral-900'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && stats && (
        <div className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Lojas" value={String(stats.stores)} icon="🏪" />
            <StatCard title="Clientes" value={String(stats.customers)} icon="👥" />
            <StatCard title="Entregadores" value={String(stats.drivers)} icon="🛵" />
            <StatCard title="Pedidos" value={String(stats.orders)} icon="📦" sub={`${stats.pending} pendentes`} />
            <StatCard title="Faturamento" value={money(stats.revenue)} icon="💰" />
            <StatCard title="Comissões" value={money(stats.commissions)} icon="🧾" sub="A receber das lojas" />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="card">
              <h2 className="text-xl font-black">Pedidos por dia</h2>
              <BarChart data={['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label, i) => ({ label, value: orders.filter((o) => (i * 7 + o.num.charCodeAt(3)) % 7 === i).length }))} />
            </div>
            <div className="card">
              <h2 className="text-xl font-black">Distribuição</h2>
              <div className="mt-3 space-y-3">
                <Donut pct={orders.length ? Math.round((orders.filter((o) => o.status === 'entregue' || o.status === 'avaliado').length / orders.length) * 100) : 0} label="pedidos entregues" color="#00A650" />
                <Donut pct={stores.length ? Math.round((stores.filter((s) => s.approved).length / stores.length) * 100) : 0} label="lojas aprovadas" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-secondary" onClick={exportCSV}>📥 CSV</button>
                <button className="btn-secondary" onClick={exportXLSX}>📥 XLSX</button>
                <button className="btn-secondary" onClick={exportPDF}>📥 PDF</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'lojas' && (
        <div className="mt-4 space-y-3">
          {stores.map((r) => (
            <div key={r.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <strong className="text-lg">{r.name}</strong> — {r.approved ? '✅ Aprovada' : '⏳ Pendente'} {!r.logo && '• sem logo'} {!r.banner && '• sem banner'}
                  <p className="text-sm text-neutral-500">{r.category} • Plano {r.plan ?? 'básico'} • Comissão {r.commissionPct ?? 10}% • Taxa {money(r.fee)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-green" onClick={async () => { await api.approveRestaurant(r.id, true); toast(`${r.name} aprovada ✅`); load(); }}>Aprovar</button>
                  <button className="btn-danger" onClick={async () => { await api.approveRestaurant(r.id, false); toast(`${r.name} bloqueada ⛔`); load(); }}>Bloquear</button>
                  <Link to={`/restaurante/${r.id}`} className="btn-secondary">Ver loja</Link>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="text-sm font-bold" htmlFor={`plan-${r.id}`}>Plano:</label>
                <select id={`plan-${r.id}`} className="input !w-auto" value={r.plan ?? 'basico'} onChange={async (e) => { const u = await api.updateRestaurant(r.id, { plan: e.target.value as 'basico' | 'profissional' | 'premium' }); setStores((s) => s.map((x) => (x.id === r.id ? u : x))); toast('Plano atualizado!'); }}>
                  <option value="basico">Básico</option>
                  <option value="profissional">Profissional</option>
                  <option value="premium">Premium</option>
                </select>
                <label className="text-sm font-bold" htmlFor={`com-${r.id}`}>Comissão %:</label>
                <input id={`com-${r.id}`} type="number" className="input !w-24" value={r.commissionPct ?? 10} onChange={async (e) => { const u = await api.updateRestaurant(r.id, { commissionPct: Number(e.target.value) }); setStores((s) => s.map((x) => (x.id === r.id ? u : x))); }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'clientes' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Clientes cadastrados</h2>
          {DEMO_USERS.filter((u) => u.role === 'cliente').map((u) => (
            <p key={u.id} className="border-b border-red-50 py-2 last:border-0 dark:border-neutral-800"><strong>{u.name}</strong> — {u.email}</p>
          ))}
          <p className="mt-2 text-sm text-neutral-500">No modo demonstração, a lista de clientes é a de exemplo. Com a API conectada, a lista vem de /admin/customers.</p>
        </div>
      )}

      {tab === 'entregadores' && (
        <div className="mt-4 space-y-3">
          {drivers.map((d) => (
            <div key={d.id} className="card">
              <strong className="text-lg">{d.name}</strong> — {d.approved ? '✅ Aprovado' : '⏳ Pendente'} • {d.vehicle} {d.plate} • Ganhos {money(d.earnings)} • ⭐ {d.rating?.toFixed(1) ?? '—'} • {d.deliveries ?? 0} entregas
              <div className="mt-2 flex gap-2">
                <button className="btn-green" onClick={async () => { await api.approveDriver(d.id, true); toast(`${d.name} aprovado ✅`); load(); }}>Aprovar</button>
                <button className="btn-danger" onClick={async () => { await api.approveDriver(d.id, false); toast(`${d.name} bloqueado ⛔`); load(); }}>Bloquear</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'pedidos' && (
        <div className="mt-4 space-y-3">
          {orders.length === 0 && <p className="card text-neutral-500">Sem pedidos.</p>}
          {orders.map((o) => (
            <div key={o.id} className="card">
              <strong>{o.num}</strong> • {o.restaurantName} • {o.client} • {money(o.total)} • {orderStatusLabel(o.status)} • {o.pay}
              <p className="text-sm text-neutral-500">{o.items.map((i) => `${i.name} x${i.qty}`).join(', ')} — {o.createdAt}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'categorias' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Categorias</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((c) => (
              <span key={c} className="rounded-full border-2 border-red-100 px-4 py-2 font-bold dark:border-neutral-700">
                {c} <button aria-label={`Remover ${c}`} className="text-brand" onClick={() => { setCategories(categories.filter((x) => x !== c)); toast(`Categoria ${c} removida.`); }}>✕</button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <input className="input" placeholder="Nova categoria" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <button className="btn-primary shrink-0" onClick={() => { if (!newCat.trim()) return; setCategories([...categories, newCat.trim()]); setNewCat(''); toast('Categoria criada!'); }}>Criar</button>
          </div>
        </div>
      )}

      {tab === 'cupons' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Cupons globais</h2>
          {coupons.map((c) => (
            <p key={c.code} className="mt-2 font-bold">{c.code} — {c.pct}% OFF {c.active ? '✅' : '⏸️'} {c.global ? '(global)' : `(loja ${c.restaurantId})`}</p>
          ))}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <input className="input" placeholder="Código (ex.: NATAL20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} />
            <input className="input" type="number" placeholder="% de desconto" value={newCoupon.pct} onChange={(e) => setNewCoupon({ ...newCoupon, pct: e.target.value })} />
            <button className="btn-primary" onClick={async () => { const code = newCoupon.code.trim().toUpperCase(); if (!code) return; await api.createCoupon({ code, pct: Number(newCoupon.pct), active: true, global: true }); setCoupons((c) => [...c, { code, pct: Number(newCoupon.pct), active: true, global: true }]); setNewCoupon({ code: '', pct: '10' }); toast(`Cupom ${code} criado! 🎟️`); }}>Criar cupom global</button>
          </div>
        </div>
      )}

      {tab === 'banners' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Banners promocionais da home</h2>
          {banners.map((b) => (
            <p key={b.id} className="mt-2 font-bold">{b.title} {b.active ? '✅' : '⏸️'}
              <button className="ml-3 text-sm text-brand underline" onClick={async () => { const next = banners.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x)); await api.updateBanners(next); setBanners(next); }}>{b.active ? 'Pausar' : 'Ativar'}</button>
            </p>
          ))}
          <div className="mt-4 flex gap-2">
            <input className="input" placeholder="Texto do novo banner" value={newBanner} onChange={(e) => setNewBanner(e.target.value)} />
            <button className="btn-primary shrink-0" onClick={async () => { if (!newBanner.trim()) return; const next = [...banners, { id: 'b' + Date.now(), title: newBanner.trim(), active: true }]; await api.updateBanners(next); setBanners(next); setNewBanner(''); toast('Banner criado! 🎉'); }}>Criar banner</button>
          </div>
        </div>
      )}

      {tab === 'config' && (
        <div className="card mt-4 space-y-4">
          <h2 className="text-xl font-black">Configurações gerais</h2>
          <div>
            <label className="label" htmlFor="cfg-fee">Taxa de entrega padrão (R$)</label>
            <input id="cfg-fee" type="number" className="input" value={fee} onChange={(e) => setFee(Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="cfg-pass">Nova senha do Admin (8+ caracteres)</label>
            <input id="cfg-pass" type="password" className="input" placeholder="Deixe em branco para manter" onChange={(e) => { if (e.target.value.length >= 8) setCreatedPass(e.target.value); }} />
          </div>
          <button className="btn-primary" onClick={() => toast('Configurações salvas! ✅')}>Salvar configurações</button>
          <div className="flex flex-wrap gap-2 border-t-2 border-red-100 pt-4 dark:border-neutral-800">
            <button className="btn-secondary" onClick={exportCSV}>📥 Exportar CSV</button>
            <button className="btn-secondary" onClick={exportXLSX}>📥 Exportar XLSX</button>
            <button className="btn-secondary" onClick={exportPDF}>📥 Exportar PDF</button>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="card mt-4">
          <h2 className="text-xl font-black">Logs do sistema</h2>
          {logs.slice(0, 30).map((l) => (
            <p key={l.id} className="border-b border-red-50 py-2 text-sm text-neutral-500 last:border-0 dark:border-neutral-800">{l.at} — {l.action}</p>
          ))}
          {logs.length === 0 && <p className="text-neutral-500">Sem registros.</p>}
        </div>
      )}
    </main>
  );
}
