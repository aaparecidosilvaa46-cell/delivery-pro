export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">Política de Privacidade — LGPD</h1>
      <p className="mt-2 text-sm text-neutral-500">Última atualização: 29 de dezembro de 2026.</p>
      <div className="card mt-4 space-y-4 leading-relaxed">
        <section>
          <h2 className="text-xl font-black">1. Quem somos</h2>
          <p>O Delivery Pro é uma plataforma de delivery que conecta clientes, restaurantes e entregadores. Esta política explica, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD), quais dados coletamos, por que coletamos e quais são os seus direitos.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">2. Dados que coletamos</h2>
          <p><strong>Dados de cadastro:</strong> nome, e-mail, telefone e senha (armazenada com criptografia). <strong>Dados de pedido:</strong> endereço de entrega, itens, forma de pagamento e histórico. <strong>Dados de uso:</strong> páginas visitadas e preferências (como tema claro/escuro), guardadas no seu navegador.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">3. Para que usamos seus dados</h2>
          <p>Para criar e gerenciar sua conta, processar e entregar pedidos, permitir o pagamento (Pix, dinheiro ou cartão na entrega), prestar suporte e melhorar o serviço. Não vendemos seus dados a terceiros.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">4. Compartilhamento</h2>
          <p>Seus dados de pedido são compartilhados apenas com a loja e o entregador envolvidos naquele pedido, e com o administrador da plataforma para gestão e suporte. Não há compartilhamento para fins de publicidade sem o seu consentimento.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">5. Seus direitos (LGPD)</h2>
          <p>Você pode pedir confirmação, acesso, correção, anonimização, bloqueio ou eliminação dos seus dados, e a portabilidade para outro fornecedor. Para exercer esses direitos, fale conosco em contato@deliverypro.app ou pela página de contato.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">6. Segurança e retenção</h2>
          <p>Usamos senhas criptografadas e acesso restrito aos dados. Mantemos os dados apenas pelo tempo necessário para a prestação do serviço e o cumprimento de obrigações legais. O token de acesso (JWT) fica apenas na memória do navegador e expira com a sessão.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">7. Cookies</h2>
          <p>Usamos apenas armazenamento local essencial para preferências (como o tema) e para o funcionamento do app. Não usamos cookies de rastreamento de terceiros.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">8. Encarregado de dados</h2>
          <p>Para dúvidas sobre esta política ou sobre seus dados, contate o encarregado pelo e-mail privacidade@deliverypro.app.</p>
        </section>
      </div>
    </main>
  );
}
