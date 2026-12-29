# Mercado Pago — Pix no Delivery Pro

> Como o Pix funciona na versão profissional: QR Code do Mercado Pago +
> confirmação por webhook. O original usava "pague na chave Pix da loja e a
> loja confirma manualmente" — isso foi substituído (ver
> [`AUDITORIA.md`](AUDITORIA.md#31-críticos), item C5).

## 1. Como funciona (resumo)

```
Cliente escolhe Pix no checkout
  → backend cria o pagamento no Mercado Pago (POST /api/payments/pix)
  → Mercado Pago devolve QR Code + código copia-e-cola
  → cliente paga no app do banco
  → Mercado Pago avisa o backend via webhook (payment.updated)
  → backend valida a assinatura, consulta o pagamento e marca o pedido
    AWAITING_CONFIRMATION → RECEIVED
  → a loja vê o pedido como pago e começa o preparo
```

- Dinheiro e cartão continuam sendo "na entrega" — não passam pelo Mercado Pago.
- O pedido **só** entra na fila da loja depois que o pagamento é confirmado
  (ou quando o pagamento é dinheiro/cartão, que não precisa de confirmação).
- Se o Pix expirar sem pagamento, o pedido é cancelado automaticamente
  (`CANCELLED`, motivo `PAYMENT_EXPIRED`).

## 2. Criar as credenciais

1. Crie uma conta em <https://www.mercadopago.com.br> (conta da loja/empresa
   que vai receber — **não** use conta pessoal de teste para produção).
2. Acesse **Seu negócio → Configurações → Credenciais**:
   - **Credenciais de teste** (sandbox): `TEST-...` — para desenvolver.
   - **Credenciais de produção**: `APP_USR-...` — para o ar.
3. Copie o **Access Token** e cole em `MERCADOPAGO_ACCESS_TOKEN` no backend.
4. Em **Webhooks**, crie um webhook apontando para a URL pública do backend:
   `https://api.deliverypro.com.br/api/payments/webhook`
   e assine o evento `payment` (pagamentos). Copie o **secret** gerado e cole
   em `MERCADOPAGO_WEBHOOK_SECRET`.
5. **Nunca** coloque o Access Token no frontend nem em variável `VITE_*` —
   ele fica só no backend (`.env`).

> O Access Token de teste começa com `TEST-` e o de produção com `APP_USR-`.
> Se o token no ambiente não bater com o ambiente esperado, o backend recusa
> subir (fail fast) — confira o log de boot.

## 3. Configurar o webhook

| Item | Valor |
|---|---|
| URL | `https://<dominio-da-api>/api/payments/webhook` |
| Eventos | `payment` (created/updated) |
| Secret | gerado no painel do Mercado Pago → `MERCADOPAGO_WEBHOOK_SECRET` |

O backend valida cada notificação:

1. Assinatura HMAC (`x-signature`) com o `MERCADOPAGO_WEBHOOK_SECRET`.
2. Consulta o pagamento na API do Mercado Pago (não confia no corpo da
   notificação).
3. Idempotência: o `payment_id` já processado é ignorado (não duplica pedido
   nem repasse).
4. Responde `200` rápido; o processamento é assíncrono.

**Testar o webhook localmente:** use o túnel do provedor de hospedagem
(Railway/Render dão URL pública) ou `ngrok`/`cloudflared` apontando para o
backend local, e cadastre essa URL temporária no painel do Mercado Pago.
Lembre de trocar pela URL definitiva antes do lançamento.

## 4. Testar em sandbox

1. No backend, use o **Access Token de teste** (`TEST-...`).
2. No painel do Mercado Pago, crie um **usuário de teste** (comprador) em
   **Credenciais → Usuários de teste**.
3. Faça um pedido com Pix no frontend e pague com o QR Code usando a conta de
   teste (ou o código copia-e-cola).
4. Cartões de teste do Mercado Pago também funcionam para simular aprovação,
   recusa e pendência — veja a lista em
   <https://www.mercadopago.com.br/developers/pt/docs/checkout-api/integration-configuration/test-cards>.
5. Confira no log do backend: `payment.approved` → pedido
   `AWAITING_CONFIRMATION → RECEIVED`.
6. Simule também: pagamento recusado (pedido continua aguardando e expira),
   webhook duplicado (não duplica) e webhook com assinatura inválida
   (rejeitado com `401`).

> **Sandbox não aprova pagamento real.** Nenhum dinheiro se move com o token
> de teste. Para validar o fluxo de ponta a ponta com dinheiro real, faça uma
> compra de valor baixo (ex.: R$ 1,00) em produção antes do lançamento e
> estorne em seguida.

## 5. O que acontece sem credenciais

Se `MERCADOPAGO_ACCESS_TOKEN` **não** estiver configurado:

- `POST /api/payments/pix` responde **503** com:
  ```json
  {
    "error": "PAYMENT_PROVIDER_UNAVAILABLE",
    "message": "Pagamento via Pix indisponível no momento. Escolha dinheiro ou cartão na entrega."
  }
  ```
- O frontend mostra essa mensagem e oferece dinheiro/cartão — o checkout
  **não** trava.
- O pedido **nunca** é marcado como pago sem confirmação do Mercado Pago.

**Regra de ouro: nunca simular um pagamento aprovado.** Não existe "modo
demonstração" que marque Pix como pago sem o gateway. No seed e nos testes,
o pagamento Pix é testado com mock do SDK, nunca com aprovação falsa em
produção.

## 6. Erros comuns

| Erro / sintoma | Causa provável | O que fazer |
|---|---|---|
| `503 PAYMENT_PROVIDER_UNAVAILABLE` | Token não configurado | Preencha `MERCADOPAGO_ACCESS_TOKEN` e faça redeploy |
| `401` no webhook | Assinatura inválida | Confira `MERCADOPAGO_WEBHOOK_SECRET` e a URL cadastrada |
| Pedido preso em `AWAITING_CONFIRMATION` | Webhook não chegou | Confira a URL no painel do MP, os logs do backend e se a API está pública (não `localhost`) |
| QR Code não aparece | Token de teste em produção ou vice-versa | Confira o prefixo do token (`TEST-` vs `APP_USR-`) |
| Pagamento aprovado mas pedido cancelado | Pix expirou antes do webhook | Aumente a expiração do QR Code (padrão: 30 min) e confira o relógio do servidor (UTC) |
| Valor divergente | Total recalculado no servidor | O valor do pagamento é sempre o total do servidor, em centavos |

## 7. Repasses e taxas

- O Mercado Pago cobra uma tarifa por transação Pix (consulte a tabela vigente
  no painel do Mercado Pago — ela muda; não fixamos o valor aqui).
- O repasse ao entregador (valor configurável por restaurante) é financeiro
  interno da plataforma e **não** passa pelo Mercado Pago — o registro é feito
  no painel do Superadmin (aba Financeiro).
- Conciliação: o relatório de vendas do painel do Superadmin deve bater com o
  extrato do Mercado Pago; divergência vira alerta no log de auditoria.
