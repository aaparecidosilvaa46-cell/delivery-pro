import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../contexts/ToastContext';

export default function RecoverPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api.requestPasswordReset(email.trim().toLowerCase());
      setSent(true);
      toast('Se o e-mail existir, enviamos o link de recuperação. 📧');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o e-mail.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 pb-24">
      <div className="card mt-8">
        <h1 className="text-3xl font-black">Recuperar senha</h1>
        {sent ? (
          <>
            <p className="mt-3 font-bold text-green-600">✅ Link enviado!</p>
            <p className="text-neutral-500">Se <strong>{email}</strong> estiver cadastrado, você receberá um e-mail com o link para criar uma nova senha. Verifique também a caixa de spam.</p>
            <Link to="/login" className="btn-primary mt-5 block text-center">Voltar ao login</Link>
          </>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <p className="text-neutral-500">Informe o e-mail da sua conta e enviaremos um link para redefinir a senha.</p>
            <div>
              <label className="label" htmlFor="email">E-mail</label>
              <input id="email" type="email" required className="input" placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <p className="rounded-xl bg-red-50 p-3 font-bold text-brand dark:bg-red-950">{error}</p>}
            <button className="btn-primary w-full" disabled={sending}>{sending ? 'Enviando...' : 'Enviar link de recuperação'}</button>
            <p className="text-center text-sm"><Link className="font-bold text-brand underline" to="/login">Voltar ao login</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}
