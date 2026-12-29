# API — resumo das rotas principais

> Contrato da API da versão profissional. Base: `https://<dominio-da-api>/api`.
> Autenticação: JWT no header `Authorization: Bearer <accessToken>`, exceto
> rotas marcadas como públicas. Respostas de erro seguem o padrão
> `{ "error": "CODIGO", "message": "..." }` (mensagens em pt-BR).
> Estados do pedido e transições: ver § 3. Segurança e rate limit: ver
> [`seguranca.md`](seguranca.md).

## Convenções

- Valores monetários: **centavos** (inteiro). Ex.: R$ 33,90 = `3390`.
- Datas: ISO 8601 em UTC (`2026-12-29T19:00:00.000Z`).
- Paginação: `?page=1&limit=20` → `{ data, page, limit, total, totalPages }`.
- Erros comuns: `400` validação · `401` não autenticado · `403` sem permissão
  · `404` não encontrado · `409` transição de estado inválida ·
  `429` rate limit · `503` provedor de pagamento indisponível.

## 1. Auth — `/api/auth/*`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/auth/register` | pública | Cadastrar usuário (cliente, restaurante ou entregador) |
| POST | `/auth/login` | pública | Login → access token + cookie de refresh |
| POST | `/auth/refresh` | cookie | Renovar access token (rotaciona o refresh) |
| POST | `/auth/logout` | autenticada | Revogar o refresh token |
| GET | `/auth/me` | autenticada | Dados do usuário logado |
| PATCH | `/auth/me` | autenticada | Atualizar nome/telefone/endereço |
| POST | `/auth/me/change-password` | autenticada | Trocar senha (revoga todos os refresh tokens) |
| GET | `/auth/me/export` | autenticada | Exportar meus dados (LGPD) |
| DELETE | `/auth/me` | autenticada | Excluir/anonimizar minha conta (LGPD) |

### POST `/auth/register` — exemplo

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "password": "senha-forte-123",
  "role": "CLIENT",
  "phone": "(11) 99999-0000"
}
```

```json
// 201 Created
{
  "id": "cku1a2b3c4d5e6f7g8",
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "role": "CLIENT",
  "approved": true,
  "createdAt": "2026-12-29T19:00:00.000Z"
}
```

> `role: "RESTAURANT"` ou `"DRIVER"` cria a conta como **pendente**
> (`approved: false`) e exige aprovação do Superadmin antes do login.
> O cadastro de restaurante cria a loja vinculada (`restaurant`).

### POST `/auth/login` — exemplo

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "ana@exemplo.com", "password": "senha-forte-123" }
```

```json
// 200 OK (+ cookie HttpOnly refreshToken)
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "cku1a2b3c4d5e6f7g8",
    "name": "Ana Souza",
    "email": "ana@exemplo.com",
    "role": "CLIENT"
  }
}
```

Erros: `401 INVALID_CREDENTIALS` · `403 ACCOUNT_PENDING_APPROVAL` ·
`403 ACCOUNT_BLOCKED` · `429 TOO_MANY_ATTEMPTS`.

---

## 2. Restaurantes — `/api/restaurants`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/restaurants` | pública | Listar restaurantes aprovados (filtros `?category=&search=&open=`) |
| GET | `/restaurants/:id` | pública | Detalhe da loja + cardápio |
| GET | `/restaurants/:id/menu` | pública | Cardápio (produtos ativos) |
| POST | `/restaurants` | `SUPERADMIN` | Criar restaurante (raro — o normal é via cadastro) |
| PATCH | `/restaurants/:id` | `RESTAURANT` (dono) ou `SUPERADMIN` | Editar dados, logo, banner, taxa, mínimo, aberto/fechado |
| POST | `/restaurants/:id/products` | `RESTAURANT` (dono) ou `SUPERADMIN` | Adicionar produto |
| PATCH | `/restaurants/:id/products/:productId` | `RESTAURANT` (dono) ou `SUPERADMIN` | Editar/pausar produto |
| DELETE | `/restaurants/:id/products/:productId` | `RESTAURANT` (dono) ou `SUPERADMIN` | Remover produto |
| GET | `/restaurants/:id/orders` | `RESTAURANT` (dono) ou `SUPERADMIN` | Pedidos da loja |
| GET | `/restaurants/:id/financial` | `RESTAURANT` (dono) ou `SUPERADMIN` | Financeiro da loja |

### GET `/restaurants?category=Lanches&search=smash` — exemplo

```json
// 200 OK
{
  "data": [
    {
      "id": "r1",
      "name": "Casa do Smash",
      "slug": "casa-do-smash",
      "category": "Lanches",
      "description": "Smash artesanal, pão brioche e batata crocante.",
      "feeCents": 500,
      "minOrderCents": 2000,
      "open": true,
      "pixKey": "smash@pix.com",
      "logoUrl": null,
      "bannerUrl": null,
      "color": "#ea1d2c"
    }
  ],
  "page": 1, "limit": 20, "total": 1, "totalPages": 1
}
```

### GET `/restaurants/:id/menu` — exemplo

```json
// 200 OK
{
  "data": [
    {
      "id": "p1",
      "name": "Smash Duplo da Casa",
      "priceCents": 3390,
      "description": "Dois smash, queijo cheddar, alface, tomate e molho da casa.",
      "imageUrl": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400",
      "stock": 20,
      "active": true,
      "addons": [
        { "name": "Bacon", "priceCents": 500 },
        { "name": "Queijo extra", "priceCents": 400 },
        { "name": "Ovo", "priceCents": 300 }
      ]
    }
  ]
}
```

---

## 3. Pedidos — `/api/orders`

### Estados (enum)

```
RECEIVED → ACCEPTED → PREPARING → READY_PICKUP → WAITING_DRIVER
         → OUT_FOR_DELIVERY → DELIVERED
         ↘ CANCELLED (a partir de RECEIVED, ACCEPTED ou AWAITING_CONFIRMATION)

AWAITING_CONFIRMATION → RECEIVED (webhook confirma o Pix)
                      → CANCELLED (Pix expirou / pagamento recusado)
```

| Estado | Descrição | Correspondência no original |
|---|---|---|
| `RECEIVED` | Pedido criado, aguardando a loja | `Aguardando loja` |
| `AWAITING_CONFIRMATION` | Pix gerado, aguardando pagamento | *(novo)* |
| `ACCEPTED` | Loja aceitou | `Aceito` |
| `PREPARING` | Em preparo | `Preparando` |
| `READY_PICKUP` | Pronto (retirada ou aguardando entregador) | `Pronto para coleta` |
| `WAITING_DRIVER` | Pronto, aguardando entregador aceitar | *(novo)* |
| `OUT_FOR_DELIVERY` | Entregador a caminho | `A caminho` |
| `DELIVERED` | Entregue | `Entregue` |
| `CANCELLED` | Cancelado/recusado (com `cancelReason`) | `Recusado` |

Transição fora do diagrama → `409 INVALID_STATUS_TRANSITION`.

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/orders` | `CLIENT` | Criar pedido |
| GET | `/orders` | autenticada | Meus pedidos (cliente) / da loja (restaurante) / todos (admin) |
| GET | `/orders/:id` | autenticada | Detalhe (só quem participa do pedido ou admin) |
| PATCH | `/orders/:id/status` | `RESTAURANT` (dono) ou `SUPERADMIN` | Avançar/recusar pedido |
| POST | `/orders/:id/cancel` | `CLIENT` (dono, só em `RECEIVED`) ou `SUPERADMIN` | Cancelar pedido |
| POST | `/orders/:id/rate` | `CLIENT` (dono, só em `DELIVERED`) | Avaliar (1–5 estrelas, 1 vez) |

### POST `/orders` — exemplo

```http
POST /api/orders
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "restaurantId": "r1",
  "type": "delivery",
  "address": "Rua das Flores, 123, Centro",
  "paymentMethod": "PIX",
  "couponCode": "BEMVINDO10",
  "items": [
    { "productId": "p1", "quantity": 1, "addons": ["Bacon"] },
    { "productId": "p3", "quantity": 2, "addons": [] }
  ]
}
```

```json
// 201 Created — o total é recalculado no servidor; o cliente não define preço
{
  "id": "o1a2b3c4d5e6f7g8h9",
  "number": "DP-482913",
  "restaurantId": "r1",
  "status": "AWAITING_CONFIRMATION",
  "type": "delivery",
  "address": "Rua das Flores, 123, Centro",
  "paymentMethod": "PIX",
  "items": [
    { "productId": "p1", "name": "Smash Duplo da Casa", "quantity": 1,
      "addons": ["Bacon"], "unitPriceCents": 3890, "totalCents": 3890 },
    { "productId": "p3", "name": "Refrigerante Lata", "quantity": 2,
      "addons": [], "unitPriceCents": 600, "totalCents": 1200 }
  ],
  "subtotalCents": 5090,
  "discountCents": 509,
  "feeCents": 500,
  "totalCents": 5081,
  "couponCode": "BEMVINDO10",
  "createdAt": "2026-12-29T19:00:00.000Z"
}
```

> Com `paymentMethod: "PIX"`, a resposta inclui `payment` com o QR Code
> (ver § 6). Com `CASH` ou `CARD`, o pedido já nasce `RECEIVED`.

### PATCH `/orders/:id/status` — exemplo

```http
PATCH /api/orders/o1a2b3c4d5e6f7g8h9/status
Authorization: Bearer <accessToken>
Content-Type: application/json

{ "status": "ACCEPTED" }
```

```json
// 200 OK
{ "id": "o1a2b3c4d5e6f7g8h9", "number": "DP-482913", "status": "ACCEPTED",
  "updatedAt": "2026-12-29T19:05:00.000Z" }
```

Para recusar: `{ "status": "CANCELLED", "cancelReason": "Sem ingrediente X" }`.

---

## 4. Entregador — `/api/driver/*`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/driver/offers` | `DRIVER` | Ofertas abertas (`WAITING_DRIVER`), só quando online |
| POST | `/driver/online` | `DRIVER` | Ficar online/offline `{ "online": true }` |
| POST | `/driver/offers/:orderId/accept` | `DRIVER` | Aceitar oferta (atômico — só o primeiro leva) |
| GET | `/driver/deliveries` | `DRIVER` | Minhas entregas (em andamento e histórico) |
| POST | `/driver/deliveries/:orderId/pickup` | `DRIVER` | Confirmar coleta |
| POST | `/driver/deliveries/:orderId/delivered` | `DRIVER` | Confirmar entrega → credita o repasse |
| GET | `/driver/earnings` | `DRIVER` | Ganhos e histórico de repasses |

### GET `/driver/offers` — exemplo

```json
// 200 OK
{
  "data": [
    {
      "orderId": "o1a2b3c4d5e6f7g8h9",
      "number": "DP-482913",
      "restaurant": { "id": "r1", "name": "Casa do Smash" },
      "address": "Rua das Flores, 123, Centro",
      "totalCents": 5081,
      "payoutCents": 500,
      "createdAt": "2026-12-29T19:00:00.000Z"
    }
  ]
}
```

Erros: `403 DRIVER_OFFLINE` (ofertas exigem online) ·
`409 OFFER_UNAVAILABLE` (outro entregador aceitou primeiro).

---

## 5. Admin — `/api/admin/*`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/admin/restaurants` | `SUPERADMIN` | Todas as lojas (com pendentes) |
| PATCH | `/admin/restaurants/:id/approve` | `SUPERADMIN` | Aprovar/bloquear loja `{ "approved": true }` |
| GET | `/admin/drivers` | `SUPERADMIN` | Todos os entregadores (com pendentes) |
| PATCH | `/admin/drivers/:id/approve` | `SUPERADMIN` | Aprovar/bloquear entregador |
| GET | `/admin/orders` | `SUPERADMIN` | Todos os pedidos (filtros por status/loja/entregador) |
| GET | `/admin/users` | `SUPERADMIN` | Todos os usuários |
| PATCH | `/admin/users/:id/block` | `SUPERADMIN` | Bloquear/desbloquear usuário |
| GET | `/admin/coupons` | `SUPERADMIN` | Cupons |
| POST | `/admin/coupons` | `SUPERADMIN` | Criar cupom |
| PATCH | `/admin/coupons/:id` | `SUPERADMIN` | Editar/desativar cupom |
| GET | `/admin/banners` | `SUPERADMIN` | Banners |
| POST | `/admin/banners` | `SUPERADMIN` | Criar banner |
| PATCH | `/admin/banners/:id` | `SUPERADMIN` | Editar/desativar banner |
| GET | `/admin/categories` | `SUPERADMIN` | Categorias |
| POST | `/admin/categories` | `SUPERADMIN` | Criar categoria |
| GET | `/admin/financial` | `SUPERADMIN` | Financeiro da plataforma |
| POST | `/admin/payouts` | `SUPERADMIN` | Registrar repasse pago a entregador |
| GET | `/admin/settings` | `SUPERADMIN` | Configurações globais |
| PATCH | `/admin/settings` | `SUPERADMIN` | Alterar configurações |
| GET | `/admin/audit-logs` | `SUPERADMIN` | Logs de auditoria (paginados) |

### POST `/admin/coupons` — exemplo

```http
POST /api/admin/coupons
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "code": "BEMVINDO10",
  "percentOff": 10,
  "minOrderCents": 0,
  "maxUses": 1000,
  "expiresAt": "2027-03-31T23:59:59.000Z",
  "restaurantId": null
}
```

```json
// 201 Created
{ "id": "c1a2b3c4d5e6f7g8h9", "code": "BEMVINDO10", "percentOff": 10,
  "active": true, "uses": 0, "maxUses": 1000 }
```

---

## 6. Pagamentos — `/api/payments/*`

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/payments/pix` | `CLIENT` | Criar pagamento Pix (QR Code) para um pedido |
| GET | `/payments/:orderId` | autenticada | Status do pagamento do pedido |
| POST | `/payments/webhook` | assinatura HMAC do Mercado Pago | Webhook do Mercado Pago (público, validado) |

### POST `/payments/pix` — exemplo

```http
POST /api/payments/pix
Authorization: Bearer <accessToken>
Content-Type: application/json

{ "orderId": "o1a2b3c4d5e6f7g8h9" }
```

```json
// 201 Created
{
  "orderId": "o1a2b3c4d5e6f7g8h9",
  "paymentId": "mp_123456789",
  "status": "pending",
  "qrCode": "00020126580014BR.GOV.BCB.PIX0136...",
  "qrCodeBase64": "iVBORw0KGgoAAAANSUhEUgAA...",
  "expiresAt": "2026-12-29T19:30:00.000Z"
}
```

Sem credenciais do Mercado Pago → `503 PAYMENT_PROVIDER_UNAVAILABLE`
(ver [`mercado-pago.md`](mercado-pago.md#5-o-que-acontece-sem-credenciais)).
O pagamento **nunca** é simulado como aprovado.

---

## 7. Favoritos e avaliação

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/favorites` | `CLIENT` | Lojas favoritadas |
| POST | `/favorites/:restaurantId` | `CLIENT` | Favoritar |
| DELETE | `/favorites/:restaurantId` | `CLIENT` | Desfavoritar |

A avaliação do pedido está em `POST /orders/:id/rate` (§ 3).
