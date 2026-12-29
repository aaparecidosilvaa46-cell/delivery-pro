import { Link } from 'react-router-dom';

const PLANS = [
  {
    name: 'Básico', price: 'R$ 29', period: '/mês', tag: 'Para começar',
    features: ['1 loja', 'Cardápio com fotos', 'Pedidos ilimitados', 'Pagamento via Pix', 'Cupom de boas-vindas', 'Suporte por e-mail'],
    highlight: false,
  },
  {
    name: 'Profissional', price: 'R$ 49', period: '/mês', tag: 'O mais escolhido 🔥',
    features: ['Tudo do Básico', 'Painel do entregador', 'Cupons e promoções', 'Logo e banner personalizados', 'Relatórios e exportação CSV', 'Comissão reduzida (10%)', 'Suporte prioritário'],
    highlight: true,
  },
  {
    name: 'Premium', price: 'R$ 99', period: '/mês', tag: 'Para crescer',
    features: ['Tudo do Profissional', 'Lojas ilimitadas', 'Combos e variações', 'Gestão de funcionários', 'Exportação XLSX e PDF', 'Comissão reduzida (8%)', 'Gerente de conta dedicado'],
    highlight: false,
  },
];

export default function Pricing() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <section className="mt-6 text-center">
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Planos que cabem no seu bolso 💰</h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-neutral-500">Comece grátis por 30 dias. Cancele quando quiser, sem multa.</p>
      </section>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className={`card fade-up flex flex-col text-center ${p.highlight ? 'scale-[1.03] border-4 border-brand shadow-brand' : ''}`}>
            {p.highlight && <span className="mx-auto -mt-9 rounded-full bg-gradient-to-r from-brand to-brand-orange px-4 py-1 text-sm font-black text-white shadow-brand">{p.tag}</span>}
            {!p.highlight && <span className="text-sm font-extrabold text-neutral-400">{p.tag}</span>}
            <h2 className="mt-2 text-2xl font-black">{p.name}</h2>
            <p className="mt-2"><span className="text-5xl font-black text-brand">{p.price}</span><span className="font-bold text-neutral-500">{p.period}</span></p>
            <ul className="mt-5 flex-1 space-y-2 text-left">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2 font-bold"><span className="text-green-600">✓</span>{f}</li>
              ))}
            </ul>
            <Link to="/cadastro" className={`mt-6 ${p.highlight ? 'btn-primary' : 'btn-secondary'} block`}>Começar grátis</Link>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-neutral-500">
        Preços de lançamento. Comissão por pedido conforme o plano. Pix sem gateway real nesta versão: a loja confirma o pagamento manualmente.
      </p>
      <div className="card mt-6 text-center">
        <h2 className="text-2xl font-black">Ainda em dúvida?</h2>
        <p className="text-neutral-500">Veja a demonstração com contas de exemplo ou fale conosco.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link to="/demo" className="btn-secondary">▶ Ver demonstração</Link>
          <Link to="/contato" className="btn-secondary">Fale conosco</Link>
        </div>
      </div>
    </main>
  );
}
