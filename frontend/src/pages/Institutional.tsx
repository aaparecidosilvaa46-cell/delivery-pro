import { Link } from 'react-router-dom';

const FEATURES = [
  { icon: '🛒', title: 'Cliente e loja juntos', text: 'Seu cliente pede no celular e você acompanha tudo no mesmo lugar.' },
  { icon: '🛵', title: 'Entregador separado', text: 'Painel próprio para o entregador: ofertas, coleta, entrega e ganhos.' },
  { icon: '💳', title: 'Pix, dinheiro e cartão', text: 'Receba no Pix da sua loja com confirmação manual — sem gateway caro no começo.' },
  { icon: '📦', title: 'Acompanhamento em tempo real', text: 'Do pedido aceito até a entrega, o cliente vê cada etapa.' },
  { icon: '🎟️', title: 'Cupons e promoções', text: 'Crie cupons como BEMVINDO10 e promoções por produto.' },
  { icon: '🖼️', title: 'Logo e banner por loja', text: 'Sua marca em destaque: foto de capa, logo redonda e cores próprias.' },
  { icon: '📊', title: 'Relatórios e comissões', text: 'Vendas, ticket médio, comissões e exportação em CSV, XLSX e PDF.' },
  { icon: '🔒', title: 'Admin que gerencia tudo', text: 'Aprove lojas e entregadores, gerencie cupons, banners e configurações.' },
];

export default function Institutional() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <section className="fade-up mt-6 rounded-[28px] bg-gradient-to-r from-brand-dark via-brand to-brand-orange px-6 py-12 text-center text-white shadow-brand sm:py-16">
        <h1 className="text-4xl font-black tracking-tight sm:text-6xl">Seu delivery vendendo<br />enquanto você cozinha. 🔥</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg font-bold">O Delivery Pro é o sistema completo para o seu restaurante: cardápio online, pedidos em tempo real, entregador e pagamento via Pix — sem mensalidade absurda.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/cadastro" className="rounded-2xl bg-white px-8 py-4 text-lg font-black text-brand shadow-xl hover:-translate-y-0.5">Criar minha loja grátis →</Link>
          <Link to="/precos" className="rounded-2xl bg-neutral-900 px-8 py-4 text-lg font-black text-white shadow-xl hover:-translate-y-0.5">Ver planos</Link>
        </div>
        <p className="mt-4 text-sm font-bold text-red-100">30 dias grátis no plano Profissional • Sem cartão de crédito</p>
      </section>

      <h2 className="mt-12 text-center text-3xl font-black">Tudo o que o seu delivery precisa</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="card fade-up text-center">
            <p className="text-4xl">{f.icon}</p>
            <h3 className="mt-2 text-lg font-black">{f.title}</h3>
            <p className="mt-1 text-sm text-neutral-500">{f.text}</p>
          </div>
        ))}
      </div>

      <section className="card mt-12 text-center">
        <h2 className="text-3xl font-black">Como funciona?</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div><p className="text-4xl">1️⃣</p><p className="mt-2 font-black">Cadastre sua loja</p><p className="text-sm text-neutral-500">Monte o cardápio com fotos, preços, adicionais e tamanhos.</p></div>
          <div><p className="text-4xl">2️⃣</p><p className="mt-2 font-black">Receba pedidos</p><p className="text-sm text-neutral-500">Aceite, prepare e avise quando estiver pronto para coleta.</p></div>
          <div><p className="text-4xl">3️⃣</p><p className="mt-2 font-black">Entregue e receba</p><p className="text-sm text-neutral-500">O entregador coleta, entrega e você recebe no Pix.</p></div>
        </div>
        <Link to="/demo" className="btn-primary mt-8 inline-block">▶ Ver demonstração com contas de exemplo</Link>
      </section>

      <section className="mt-12 text-center">
        <h2 className="text-3xl font-black">Pronto para vender mais?</h2>
        <p className="mt-2 text-neutral-500">Junte-se às lojas que já vendem com o Delivery Pro.</p>
        <Link to="/precos" className="btn-primary mt-5 inline-block">Escolher meu plano →</Link>
      </section>
    </main>
  );
}
