import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-16 border-t-4 border-brand bg-white dark:bg-neutral-900">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-4">
        <div>
          <p className="text-2xl font-black text-brand">🍔 Delivery Pro</p>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            Peça, acompanhe e receba. Lanches, pizzas, marmitas e mais — com entrega rápida e Pix.
          </p>
        </div>
        <div>
          <p className="font-extrabold">Para você</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link className="text-brand hover:underline" to="/">Buscar restaurantes</Link></li>
            <li><Link className="text-brand hover:underline" to="/pedidos">Meus pedidos</Link></li>
            <li><Link className="text-brand hover:underline" to="/favoritos">Favoritos</Link></li>
            <li><Link className="text-brand hover:underline" to="/demo">Área de demonstração</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-extrabold">Para o seu negócio</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link className="text-brand hover:underline" to="/institucional">Venda mais com o Delivery Pro</Link></li>
            <li><Link className="text-brand hover:underline" to="/precos">Planos e preços</Link></li>
            <li><Link className="text-brand hover:underline" to="/recursos">Recursos</Link></li>
            <li><Link className="text-brand hover:underline" to="/loja">Painel da loja</Link></li>
            <li><Link className="text-brand hover:underline" to="/entregador">Seja entregador</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-extrabold">Ajuda e legal</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link className="text-brand hover:underline" to="/contato">Fale conosco</Link></li>
            <li><Link className="text-brand hover:underline" to="/privacidade">Privacidade (LGPD)</Link></li>
            <li><Link className="text-brand hover:underline" to="/termos">Termos de uso</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-red-100 dark:border-neutral-800 py-4 text-center text-xs text-neutral-400">
        Delivery Pro — Pix sem gateway real nesta versão: o pagamento é confirmado pela loja. © 2026
      </p>
    </footer>
  );
}
