import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await login(email.trim().toLowerCase(), password);
      toast('Bem-vindo(a) de volta! 🎉');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'E-mail ou senha inválidos.');
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 pb-24">
      <div className="card mt-8">
        <h1 className="text-3xl font-black">Entrar</h1>
        <p className="text-neutral-500">Acesse sua conta do Delivery Pro.</p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="email">E-mail</label>
            <input id="email" type="email" required className="input" placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">Senha</label>
            <input id="password" type="password" required className="input" placeholder="Sua senha" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p className="rounded-xl bg-red-50 p-3 font-bold text-brand dark:bg-red-950">{error}</p>}
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link className="font-bold text-brand underline" to="/recuperar-senha">Esqueci minha senha</Link>
          {' • '}
          <Link className="font-bold text-brand underline" to="/cadastro">Criar conta</Link>
        </p>
        <p className="mt-4 rounded-2xl bg-red-50 p-3 text-sm dark:bg-red-950">
          <strong>Contas de demonstração</strong> (senha <code>123456</code>, admin <code>admin123</code>):<br />
          cliente@exemplo.com • loja@exemplo.com • entregador@exemplo.com • admin@deliverypro.com<br />
          <Link className="font-bold text-brand underline" to="/demo">Ver todas na página de demo →</Link>
        </p>
      </div>
    </main>
  );
}
