import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useTheme } from '../contexts/ThemeContext';

export default function Header() {
  const { user, logout, demo } = useAuth();
  const { count } = useCart();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40">
      {demo && (
        <div className="bg-amber-400 text-neutral-900 text-center text-xs sm:text-sm font-extrabold px-3 py-1.5">
          ⚠️ MODO DEMONSTRAÇÃO — a API está fora do ar. Os dados exibidos são de exemplo e não são reais.{' '}
          <Link to="/demo" className="underline">Saiba mais</Link>
        </div>
      )}
      <div className="bg-gradient-to-r from-brand-dark via-brand to-brand-orange text-white shadow-brand">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-3xl shadow-lg">🍔</span>
            <span>
              <strong className="block text-2xl leading-none tracking-tight drop-shadow">Delivery Pro</strong>
              <small className="font-bold text-red-100">Peça, acompanhe e receba</small>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <NavLink to="/favoritos" className="btn-ghost hidden sm:inline-block">❤️ Favoritos</NavLink>
            <NavLink to="/pedidos" className="btn-ghost hidden sm:inline-block">📦 Meus pedidos</NavLink>
            <button onClick={toggle} className="btn-ghost" aria-label="Alternar tema claro/escuro" title="Claro / escuro">
              {dark ? '☀️' : '🌙'}
            </button>
            {user ? (
              <>
                <button onClick={() => navigate('/perfil')} className="btn-ghost">👤 {user.name.split(' ')[0]}</button>
                <button onClick={() => { logout(); navigate('/'); }} className="btn-ghost">Sair</button>
              </>
            ) : (
              <button onClick={() => navigate('/login')} className="btn-ghost">Entrar</button>
            )}
            <Link to="/sacola" className="animate-bag rounded-xl bg-neutral-900 px-4 py-2.5 font-extrabold text-white shadow-lg">
              🛍️ Sacola ({count})
            </Link>
          </div>
        </div>
      </div>
      <nav className="border-b-[3px] border-brand bg-white dark:bg-neutral-900">
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2.5">
          <NavLink to="/" className={({ isActive }) => `whitespace-nowrap rounded-2xl border-2 px-4 py-2.5 font-black ${isActive ? 'bg-gradient-to-r from-brand to-brand-orange text-white border-brand shadow-brand' : 'border-red-100 dark:border-neutral-700 bg-brand-bg dark:bg-neutral-800'}`}>
            🛒 Cliente e Loja
          </NavLink>
          <NavLink to="/entregador" className={({ isActive }) => `whitespace-nowrap rounded-2xl border-2 px-4 py-2.5 font-black ${isActive ? 'bg-gradient-to-r from-brand to-brand-orange text-white border-brand shadow-brand' : 'border-red-100 dark:border-neutral-700 bg-brand-bg dark:bg-neutral-800'}`}>
            🛵 Entregador
          </NavLink>
          <NavLink to="/admin" className={({ isActive }) => `whitespace-nowrap rounded-2xl border-2 px-4 py-2.5 font-black ${isActive ? 'bg-gradient-to-r from-brand to-brand-orange text-white border-brand shadow-brand' : 'border-red-100 dark:border-neutral-700 bg-brand-bg dark:bg-neutral-800'}`}>
            🔒 Admin
          </NavLink>
          <NavLink to="/loja" className={({ isActive }) => `whitespace-nowrap rounded-2xl border-2 px-4 py-2.5 font-black ${isActive ? 'bg-gradient-to-r from-brand to-brand-orange text-white border-brand shadow-brand' : 'border-red-100 dark:border-neutral-700 bg-brand-bg dark:bg-neutral-800'}`}>
            🏪 Minha loja
          </NavLink>
          <NavLink to="/precos" className={({ isActive }) => `whitespace-nowrap rounded-2xl border-2 px-4 py-2.5 font-black ${isActive ? 'bg-gradient-to-r from-brand to-brand-orange text-white border-brand shadow-brand' : 'border-red-100 dark:border-neutral-700 bg-brand-bg dark:bg-neutral-800'}`}>
            💰 Planos
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
