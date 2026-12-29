import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

export default function Profile() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const { toast } = useToast();

  if (!user) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <div className="card">
          <h1 className="text-2xl font-black">Meu perfil</h1>
          <p className="mt-2 text-neutral-500">Você ainda não entrou.</p>
          <Link to="/login" className="btn-primary mt-4 block text-center">Entrar</Link>
          <Link to="/cadastro" className="btn-secondary mt-2 block text-center">Criar conta</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">👤 Meu perfil</h1>
      <div className="card mt-4">
        <div className="flex items-center gap-4">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-r from-brand to-brand-orange text-3xl font-black text-white shadow-brand">
            {user.name.split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()}
          </div>
          <div>
            <p className="text-2xl font-black">{user.name}</p>
            <p className="text-neutral-500">{user.email}</p>
            <p className="text-sm font-bold">
              Papel: {user.role === 'cliente' ? 'Cliente' : user.role === 'loja' ? 'Estabelecimento' : user.role === 'entregador' ? 'Entregador' : 'Admin'}
              {user.approved === false && ' • ⏳ Aguardando aprovação do Admin'}
            </p>
            {user.vehicle && <p className="text-sm text-neutral-500">🛵 {user.vehicle} {user.plate} • Pix {user.pix || '—'}</p>}
          </div>
        </div>
      </div>

      <div className="card mt-4 space-y-3">
        <h2 className="text-xl font-black">Preferências</h2>
        <button className="btn-secondary w-full" onClick={() => { toggle(); toast(dark ? 'Tema claro ativado ☀️' : 'Tema escuro ativado 🌙'); }}>
          {dark ? '☀️ Usar tema claro' : '🌙 Usar tema escuro'}
        </button>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link to="/pedidos" className="btn-secondary block text-center">📦 Meus pedidos</Link>
          <Link to="/favoritos" className="btn-secondary block text-center">❤️ Favoritos</Link>
          {user.role === 'loja' && <Link to="/loja" className="btn-secondary block text-center">🏪 Painel da loja</Link>}
          {user.role === 'entregador' && <Link to="/entregador" className="btn-secondary block text-center">🛵 Painel do entregador</Link>}
          {user.role === 'admin' && <Link to="/admin" className="btn-secondary block text-center">🔒 Painel Admin</Link>}
        </div>
        <button className="btn-danger w-full" onClick={() => { logout(); toast('Você saiu da conta. Até já! 👋', 'info'); }}>
          Sair da conta
        </button>
      </div>
    </main>
  );
}
