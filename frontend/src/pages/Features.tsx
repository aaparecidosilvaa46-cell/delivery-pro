import { Link } from 'react-router-dom';

const GROUPS = [
  { title: 'Para o cliente', items: ['Busca inteligente por prato ou restaurante', 'Categorias e filtros', 'Sacola com adicionais, tamanhos e observações', 'Cupom de desconto (ex.: BEMVINDO10)', 'Pix, dinheiro ou cartão na entrega', 'Acompanhamento em tempo real (9 estados)', 'Avaliação com estrelas e favoritos'] },
  { title: 'Para a loja', items: ['Dashboard de vendas e ticket médio', 'Pedidos em tempo real com polling', 'Aceitar, recusar e avançar status', 'Cardápio: produtos, adicionais, variações e tamanhos', 'Controle de estoque e produto indisponível', 'Promoções, combos e cupons próprios', 'Logo e banner personalizados', 'Horários, taxa de entrega e pedido mínimo', 'Relatórios com exportação CSV, XLSX e PDF'] },
  { title: 'Para o entregador', items: ['Online/offline', 'Ofertas de entrega em tempo real', 'Aceitar ou recusar ofertas', 'Confirmar coleta e entrega', 'Ganhos por entrega e histórico', 'Avaliações dos clientes'] },
  { title: 'Para o Admin', items: ['Dashboard com contadores e gráficos', 'Aprovar e bloquear lojas e entregadores', 'Gerenciar clientes, pedidos e categorias', 'Cupons globais e banners promocionais', 'Comissão por loja e planos Básico/Profissional/Premium', 'Configurações gerais e logs do sistema'] },
];

export default function Features() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24">
      <h1 className="mt-6 text-4xl font-black tracking-tight">Recursos do Delivery Pro ✨</h1>
      <p className="mt-2 text-lg text-neutral-500">Tudo que cliente, loja, entregador e admin precisam — num só sistema.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {GROUPS.map((g) => (
          <div key={g.title} className="card fade-up">
            <h2 className="text-xl font-black text-brand">{g.title}</h2>
            <ul className="mt-3 space-y-2">
              {g.items.map((i) => (
                <li key={i} className="flex gap-2 font-bold"><span className="text-green-600">✓</span>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-8 text-center">
        <Link to="/precos" className="btn-primary inline-block">Ver planos e começar →</Link>
      </div>
    </main>
  );
}
