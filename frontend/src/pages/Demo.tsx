import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { DEMO_USERS } from '../data/demo';

const ROLE_LABEL: Record<string, string> = {
  cliente: 'Cliente',
  loja: 'Estabelecimento (loja)',
  entregador: 'Entregador',
  admin: 'Admin (superadmin)',
};

const ROLE_LINK: Record<string, string> = {
  cliente: '/',
  loja: '/loja',
  entregador: '/entregador',
  admin: '/admin',
};

export default function Demo() {
  const { login, demo, apiDown } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState('');

  const enterAs = async (email: string, password: string, role: string) => {
    setBusy(email);
    try {
      await login(email, password);
      toast(`Entrou como ${ROLE_LABEL[role]} (demo) 🎉`);
      navigate(ROLE_LINK[role]);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível entrar.', 'error');
    } finally {
      setBusy('');
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">▶ Área de demonstração</h1>
      <div className="mt-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
        {apiDown || demo ? (
          <>⚠️ <strong>Modo demonstração ativo:</strong> a API está fora do ar, então tudo o que você fizer aqui usa dados de exemplo locais. Nada é real: pedidos, pagamentos e cadastros somem ao recarregar a página.</>
        ) : (
          <>✅ A API está conectada. Estas contas também funcionam no ambiente real (dados de exemplo do backend). Se a API cair, o site entra automaticamente no modo demonstração.</>
        )}
      </div>

      <p className="mt-4 text-neutral-500">
        Toque em “Entrar como” para testar cada papel do sistema sem digitar nada. As senhas são apenas de demonstração — nunca use senhas reais aqui.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {DEMO_USERS.map((u) => (
          <div key={u.id} className="card fade-up">
            <p className="text-3xl">{u.role === 'cliente' ? '🛒' : u.role === 'loja' ? '🏪' : u.role === 'entregador' ? '🛵' : '🔒'}</p>
            <h2 className="mt-1 text-xl font-black">{ROLE_LABEL[u.role]}</h2>
            <p className="font-bold">{u.name}</p>
            <p className="text-sm text-neutral-500">{u.email}</p>
            <p className="text-sm text-neutral-500">Senha: <code className="rounded bg-red-50 px-1 font-bold text-brand dark:bg-red-950">{u.password}</code></p>
            {u.role === 'loja' && <p className="text-sm text-neutral-500">Loja: Casa do Smash • Plano Profissional</p>}
            {u.role === 'entregador' && <p className="text-sm text-neutral-500">Moto ABC1D23 • Pix carlos@pix.com</p>}
            <button className="btn-primary mt-3 w-full" disabled={!!busy} onClick={() => enterAs(u.email, u.password, u.role)}>
              {busy === u.email ? 'Entrando...' : `Entrar como ${ROLE_LABEL[u.role].toLowerCase()}`}
            </button>
          </div>
        ))}
      </div>

      <div className="card mt-6">
        <h2 className="text-xl font-black">O que testar em cada papel</h2>
        <ul className="mt-2 space-y-1 font-bold">
          <li>🛒 <strong>Cliente:</strong> busque “smash”, adicione o Smash Duplo com bacon, aplique o cupom <code className="text-brand">BEMVINDO10</code> e finalize com Pix.</li>
          <li>🏪 <strong>Loja:</strong> aceite o pedido, mude o status, edite um produto e crie um cupom.</li>
          <li>🛵 <strong>Entregador:</strong> fique online, aceite uma oferta e confirme a entrega.</li>
          <li>🔒 <strong>Admin:</strong> senha <code className="text-brand">admin123</code> — aprove lojas, veja o financeiro e exporte relatórios em CSV, XLSX e PDF.</li>
        </ul>
        <Link to="/" className="btn-secondary mt-4 inline-block">← Voltar para a home</Link>
      </div>
    </main>
  );
}
