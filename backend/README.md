# Delivery Pro — Backend

Backend profissional do Delivery Pro. Substitui o app original de página única
(`delivery-pro/`, localStorage + hash próprio não criptográfico) por API com
banco PostgreSQL compartilhado, autenticação real (bcrypt + JWT), isolamento
entre lojas, validação no servidor e gateway Mercado Pago.

## Auditoria do projeto original (resumo)

| Problema original | Correção aqui |
|---|---|
| Dados em localStorage (cada aparelho vê só os seus) | PostgreSQL via Prisma |
| Senha com hash próprio (`h` + soma) | bcrypt (12 rounds) |
| Sem isolamento entre lojas | `ownerId` verificado em toda rota de dono → 403 |
| Sem validação de servidor (preço vinha do cliente) | Preços recalculados no servidor a partir do banco |
| Pix sem gateway, confirmação manual | Mercado Pago; sem token, checkout retorna 503 (nunca simula aprovado) |
| Sem rate limit | 5 tentativas de login / 15 min |
| Sem testes | Vitest + Supertest (unitários + API) |

## Stack

Node.js 20 + TypeScript + Express, Prisma + PostgreSQL, Zod, bcrypt,
JWT access (15 min) + refresh (7 dias, rotação, revogação em tabela),
helmet, CORS, express-rate-limit, AuditLog.

## Como rodar

```bash
cp .env.example .env        # preencha DATABASE_URL e os segredos JWT (32+ caracteres)
npm install
npx prisma migrate deploy   # ou: npx prisma migrate dev --name init
npm run seed                # DEMONSTRAÇÃO apenas; não roda em produção por padrão
npm run dev                 # tsx watch — http://localhost:3000/api/health
npm run build && npm start  # produção
```

Banco de teste para os testes de API:

```bash
TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/deliverypro_test npm test
```

Sem `TEST_DATABASE_URL`, os testes de API são pulados com aviso e só os
unitários rodam.

## Contas demo (seed, senha `Demo1234!`)

| Papel | E-mail |
|---|---|
| Superadmin | superadmin@demo.deliverypro.dev |
| Cliente | cliente@demo.deliverypro.dev |
| Loja | loja@demo.deliverypro.dev |
| Entregador | entregador@demo.deliverypro.dev |

Seed: 8 categorias, Casa do Smash (Smash Duplo da Casa R$ 33,90 + bacon),
Pizzaria do Bairro, cupom `BEMVINDO10` (-10%).

## Rotas (`/api`, JSON, erros `{error}`)

- **Auth:** `POST /auth/register|login|refresh|logout|logout-all|forgot|reset`, `GET /auth/me`
  - `forgot` gera token (hash + 1h), registra log e **não envia e-mail real**
    (não há provedor configurado); a resposta é sempre genérica. Em dev, o
    token vem em `devResetToken` para testes manuais; em produção, não.
- **Restaurantes (público, só aprovados):** `GET /restaurants`, `GET /restaurants/:id`,
  `POST /restaurants`, `PUT /restaurants/:id`
- **Produtos:** `GET /restaurants/:id/products`, `POST|PUT|DELETE /restaurants/:id/products[/:productId]`
  (dono ou superadmin; outro dono recebe 403)
- **Cupons:** `GET /coupons/validate/:code`, `GET|POST /coupons`
- **Pedidos:** `POST /orders` (preços validados no servidor, cupom, taxa,
  cria `Payment PENDING`), `GET /orders` (filtrado por papel),
  `GET /orders/:id`, `PATCH /orders/:id/status` (só transições válidas),
  `GET /orders/:id/stream` (SSE, polling do banco a cada 3 s)
- **Entregador:** `POST|GET /driver/profile`, `GET /driver/offers`,
  `POST /driver/offers/:id/accept|decline`, `PATCH /driver/online`,
  `GET /driver/earnings`
- **Admin (SUPERADMIN):** `GET /admin/stats`, `PATCH /admin/restaurants/:id/approve|block`,
  `PATCH /admin/drivers/:id/approve`, `GET /admin/users`, `GET /admin/logs`,
  `GET /admin/reports/orders.csv|.xlsx|.pdf`
- **Pagamentos:** `POST /payments/checkout`, `POST /payments/webhook/mercadopago`
- **Saúde:** `GET /health`

## Fluxo de pedido

`RECEIVED → AWAITING_CONFIRMATION → ACCEPTED → PREPARING → READY_PICKUP →
WAITING_DRIVER → OUT_FOR_DELIVERY → DELIVERED` (qualquer estado inicial pode
ir para `CANCELLED`). Transição inválida retorna 400.

## Pagamentos (Mercado Pago)

- Sem `MERCADOPAGO_ACCESS_TOKEN`: `POST /payments/checkout` retorna **503**
  `Integração Mercado Pago não configurada — configure MERCADOPAGO_ACCESS_TOKEN`
  e registra um `Payment PENDING`. **Nunca simula pagamento aprovado.**
- Webhook: o pedido só vira `PAID` após confirmação consultada na API do
  Mercado Pago (o webhook sozinho não aprova). Com
  `MERCADOPAGO_WEBHOOK_SECRET`, a assinatura `x-signature` é registrada.
- Pix/dinheiro/cartão na entrega continuam existindo como métodos do pedido
  (como no app original); o Pix via gateway depende do token acima.

## Valores monetários

Sempre em **centavos (inteiros)** no banco e na API. Nunca use float para
dinheiro. `src/utils/money.ts` centraliza o cálculo da sacola.

## Limites / pendências

- Não há Postgres local neste ambiente: a migration foi escrita à mão em
  `prisma/migrations/0001_init/migration.sql` (não gerada por
  `prisma migrate dev`); valide com `npx prisma migrate deploy` num banco real.
- **Rede do sandbox:** o `npm install` direto falha (ECONNRESET no download
  dos engines do Prisma via Node). O que funcionou aqui:
  `npm install --ignore-scripts`, `npm rebuild bcrypt`, e baixar os engines
  com `curl` para `~/.cache/prisma/master/605197351a3c8bdd595af2d2a9bc3025bca48ea2/debian-openssl-3.0.x/`
  (`libquery_engine.so.node.gz` + `schema-engine.gz`), depois
  `PRISMA_QUERY_ENGINE_LIBRARY=.../libquery_engine.so.node PRISMA_SCHEMA_ENGINE_BINARY=.../schema-engine npx prisma generate`
  e copiar `libquery_engine.so.node` para
  `node_modules/.prisma/client/libquery_engine-debian-openssl-3.0.x.so.node`.
  Num ambiente com rede normal, `npm install && npx prisma generate` basta.
- Testes de API pulam sem `TEST_DATABASE_URL`.
- `forgot` não envia e-mail (falta provedor de e-mail).
- Upload de logo/banner: o campo é URL (`logoUrl`/`coverUrl`); não há
  endpoint de upload de arquivo (usar storage externo, ex.: S3).
- SSE usa polling de 3 s; para escala, trocar por Redis/pub-sub.
