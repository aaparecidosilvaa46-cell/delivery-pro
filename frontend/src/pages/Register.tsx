import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('cliente');
  const [error, setError] = useState('');
  const { register, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('A senha precisa ter 6 ou mais caracteres.'); return; }
    try {
      await register({ name: name.trim(), email: email.trim().toLowerCase(), password, role, phone: phone.trim() });
      toast(role === 'cliente' ? 'Conta criada! Bem-vindo(a)! 🎉' : 'Conta criada! Aguardando aprovação do Admin. ⏳');
      navigate(role === 'loja' ? '/loja' : role === 'entregador' ? '/entregador' : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 pb-24">
      <div className="card mt-8">
        <h1 className="text-3xl font-black">Criar conta</h1>
        <p className="text-neutral-500">Cliente, loja ou entregador — é grátis.</p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="name">Nome completo</label>
            <input id="name" required className="input" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="email">E-mail</label>
            <input id="email" type="email" required className="input" placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="phone">Telefone / WhatsApp (opcional)</label>
            <input id="phone" type="tel" className="input" placeholder="(11) 99999-9999" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">Senha (mín. 6 caracteres)</label>
            <input id="password" type="password" required className="input" placeholder="Crie uma senha" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="role">Quero entrar como</label>
            <select id="role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="cliente">Cliente</option>
              <option value="loja">Estabelecimento (loja)</option>
              <option value="entregador">Entregador</option>
            </select>
          </div>
          {role !== 'cliente' && (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Contas de loja e entregador passam por aprovação do Admin antes de ficarem ativas.
            </p>
          )}
          {error && <p className="rounded-xl bg-red-50 p-3 font-bold text-brand dark:bg-red-950">{error}</p>}
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Criando...' : 'Criar minha conta'}</button>
        </form>
        <p className="mt-4 text-center text-sm">Já tem conta? <Link className="font-bold text-brand underline" to="/login">Entrar</Link></p>
      </div>
    </main>
  );
}
