export default function Terms() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">Termos de Uso</h1>
      <p className="mt-2 text-sm text-neutral-500">Última atualização: 29 de dezembro de 2026.</p>
      <div className="card mt-4 space-y-4 leading-relaxed">
        <section>
          <h2 className="text-xl font-black">1. O serviço</h2>
          <p>O Delivery Pro é uma plataforma que conecta clientes a restaurantes e entregadores parceiros. O Delivery Pro intermedia pedidos; a preparação dos alimentos é responsabilidade da loja e a entrega é responsabilidade do entregador parceiro.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">2. Contas</h2>
          <p>Para pedir, acompanhar pedidos e usar os painéis, você precisa de uma conta com dados verdadeiros. Contas de loja e de entregador passam por aprovação do Admin. Você é responsável por manter sua senha em sigilo. Não use senhas reais de outros serviços nas contas de demonstração.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">3. Pedidos e pagamentos</h2>
          <p>Ao finalizar um pedido, você assume o compromisso de pagamento na forma escolhida (Pix, dinheiro ou cartão na entrega). Nesta versão, o Pix não usa gateway de pagamento: o cliente paga na chave Pix da loja e a loja confirma o recebimento manualmente. O cancelamento pode ser solicitado antes da loja aceitar o pedido.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">4. Preços, taxas e comissões</h2>
          <p>Os preços dos produtos, a taxa de entrega e o pedido mínimo são definidos por cada loja. Os planos para lojas (Básico, Profissional e Premium) e as comissões por pedido são os exibidos na página de preços, podendo ser alterados com aviso prévio de 30 dias.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">5. Conduta</h2>
          <p>É proibido usar a plataforma para fins ilegais, fraudar pedidos ou avaliações, ofender outros usuários ou tentar burlar os sistemas de segurança. O descumprimento pode levar ao bloqueio da conta.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">6. Disponibilidade</h2>
          <p>O serviço pode ficar indisponível temporariamente para manutenção. Quando a API estiver fora do ar, o site entra no modo demonstração, com dados de exemplo claramente marcados — pedidos feitos nesse modo não são reais.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">7. Responsabilidade</h2>
          <p>O Delivery Pro não se responsabiliza pela qualidade dos alimentos preparados pelas lojas nem por atrasos causados por terceiros, mas oferece os canais de suporte para mediar problemas entre as partes.</p>
        </section>
        <section>
          <h2 className="text-xl font-black">8. Privacidade</h2>
          <p>O tratamento dos seus dados pessoais segue a nossa Política de Privacidade, elaborada conforme a LGPD (Lei nº 13.709/2018).</p>
        </section>
        <section>
          <h2 className="text-xl font-black">9. Alterações</h2>
          <p>Estes termos podem ser atualizados; a versão vigente é sempre a publicada nesta página. Dúvidas: contato@deliverypro.app.</p>
        </section>
      </div>
    </main>
  );
}
