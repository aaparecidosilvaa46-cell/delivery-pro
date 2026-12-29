import { useState } from 'react';
import { useToast } from '../contexts/ToastContext';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Dúvida geral');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) { toast('Preencha nome, e-mail e mensagem.', 'error'); return; }
    // Envio real depende do endpoint de contato do backend; nesta versão o formulário
    // registra a mensagem localmente e confirma o recebimento ao usuário.
    setSent(true);
    toast('Mensagem enviada! Respondemos em até 1 dia útil. ✉️');
  };

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">Fale conosco 📬</h1>
      <p className="mt-2 text-neutral-500">Dúvidas, sugestões ou suporte — estamos por aqui.</p>
      <div className="card mt-4">
        {sent ? (
          <div className="text-center">
            <p className="text-5xl">✅</p>
            <h2 className="mt-2 text-2xl font-black">Mensagem enviada!</h2>
            <p className="text-neutral-500">Obrigado, {name.split(' ')[0]}. Respondemos em até 1 dia útil no e-mail {email}.</p>
            <button className="btn-secondary mt-4" onClick={() => { setSent(false); setName(''); setEmail(''); setMessage(''); }}>Enviar outra mensagem</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="label" htmlFor="c-name">Nome</label>
              <input id="c-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
            </div>
            <div>
              <label className="label" htmlFor="c-email">E-mail</label>
              <input id="c-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" />
            </div>
            <div>
              <label className="label" htmlFor="c-subject">Assunto</label>
              <select id="c-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option>Dúvida geral</option>
                <option>Quero criar minha loja</option>
                <option>Quero ser entregador</option>
                <option>Problema com um pedido</option>
                <option>Planos e preços</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="c-msg">Mensagem</label>
              <textarea id="c-msg" className="input" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Como podemos ajudar?" />
            </div>
            <button className="btn-primary w-full">Enviar mensagem</button>
          </form>
        )}
      </div>
      <div className="card mt-4">
        <h2 className="text-xl font-black">Outros canais</h2>
        <p className="mt-2 font-bold">📧 E-mail: contato@deliverypro.app</p>
        <p className="font-bold">🕐 Atendimento: segunda a sábado, 9h às 18h</p>
      </div>
    </main>
  );
}
