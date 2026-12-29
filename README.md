# Delivery Pro — versão profissional

Sistema de delivery completo: cliente e loja juntos, entregador separado e
Superadmin com "Gerenciar tudo". Versão profissional do
[Delivery Pro standalone](../delivery-pro/) — com servidor, banco de dados,
autenticação real e Pix via Mercado Pago.

> **O que mudou em relação ao standalone?** A auditoria completa está em
> [`docs/AUDITORIA.md`](docs/AUDITORIA.md). Resumo: o `localStorage` virou
> Postgres, o hash simples de senha virou bcrypt + JWT, o Pix com confirmação
> manual virou Mercado Pago com webhook, e o cálculo de total/cupom passou a
> ser feito no servidor.

## Visão geral

| Papel | O que faz |
|---|---|
| **Cliente** | Busca restaurantes, monta a sacola, aplica cupom, paga (Pix, dinheiro ou cartão na entrega), acompanha o pedido e avalia |
| **Restaurante** | Recebe pedidos, avança o preparo, gerencia cardápio, logo/banner e dados, vê o próprio financeiro |
| **Entregador** | Fica online, aceita ofertas, confirma coleta e entrega, acompanha ganhos |
| **Superadmin** | Aprova/bloqueia lojas e entregadores, gerencia cupons, banners, categorias, financeiro, repasses e configurações |

**Fluxo do pedido** (9 estados): `RECEIVED` → `ACCEPTED` → `PREPARING` →
`READY_PICKUP` → `WAITING_DRIVER` → `OUT_FOR_DELIVERY` → `DELIVERED`, com
`AWAITING_CONFIRMATION` (Pix aguardando pagamento) e `CANCELLED`.

## Arquitetura

```
delivery-pro-profissional/
├── frontend/          # React 19 + Vite + TypeScript (Vercel)
├── backend/           # Node.js + Express + Prisma + Postgres (Railway/Render)
├── docs/              # Auditoria, painéis, publicação, segurança, Mercado Pago, API
├── README.md          # este arquivo
├── .env.example       # variáveis de ambiente (sem credencial real)
├── docker-compose.yml # Postgres + backend + frontend para desenvolvimento
└── .gitignore
```

```
Cliente (navegador)
   │  HTTPS / JSON
   ▼
Frontend (Vercel, React + Vite) ── VITE_API_URL ──▶ Backend (Railway/Render)
                                                       │  Express + Prisma
                                                       ├─▶ Postgres 16
                                                       └─▶ Mercado Pago (Pix + webhook)
```

**Stack:**

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, Vite, TypeScript |
| Backend | Node.js 20, Express, Prisma, Zod, JWT, bcrypt |
| Banco | PostgreSQL 16 |
| Pagamento | Mercado Pago (Pix com QR Code + webhook) |
| Testes | Vitest (backend) + Playwright (E2E) |

## Instalação

### Pré-requisitos

- Node.js 20+ e npm
- Docker e Docker Compose **ou** Postgres 16 local
- Conta no Mercado Pago (só para testar Pix — sem ela, o Pix responde 503 e
  o resto funciona normalmente)

### 1. Clonar e instalar

```bash
git clone https://github.com/SEU-USUARIO/delivery-pro.git
cd delivery-pro/delivery-pro-profissional

# Backend
cd backend && npm install && cd ..

# Frontend
cd frontend && npm install && cd ..
```

### 2. Variáveis de ambiente

```bash
cp .env.example .env
# Edite .env com os valores do seu ambiente (veja a seção abaixo)
```

## Execução local

### Com Docker (recomendado — sobe banco + backend + frontend)

```bash
docker compose up --build
```

- Frontend: <http://localhost:5173>
- Backend: <http://localhost:3000/api/health>
- Postgres: `localhost:5432`

Para rodar **só o banco** (e backend/frontend na sua máquina):

```bash
docker compose up db
```

### Sem Docker (banco local ou na nuvem)

```bash
# 1. Garanta um Postgres 16 rodando e ajuste DATABASE_URL no .env

# 2. Backend (em um terminal)
cd backend
npm run db:migrate   # cria as tabelas
npm run db:seed      # dados de exemplo + contas demo
npm run dev          # http://localhost:3000

# 3. Frontend (em outro terminal)
cd frontend
npm run dev          # http://localhost:5173
```

> O frontend lê `VITE_API_URL` do `.env` da raiz (ou de `frontend/.env`).
> Para desenvolvimento local, use `VITE_API_URL=http://localhost:3000`.

## Migrations e seed

```bash
cd backend

npm run db:migrate   # aplica as migrations pendentes (Prisma Migrate)
npm run db:seed      # popula dados de exemplo (idempotente — pode rodar de novo)
npm run db:studio   # abre o Prisma Studio para inspecionar o banco
```

**Seed (dados de exemplo):** 8 categorias, 2 restaurantes (Casa do Smash —
inclui o Smash Duplo da Casa, R$ 33,90 — e Pizzaria do Bairro), 1 entregador,
cupom `BEMVINDO10` (−10%) e 1 banner. Igual ao seed do standalone, mas com
senhas fortes via variável de ambiente.

## Variáveis de ambiente

Copie `.env.example` para `.env`. Todas as variáveis, com explicação:

| Variável | Onde | Descrição |
|---|---|---|
| `DATABASE_URL` | backend | Conexão do Postgres (`postgresql://usuario:senha@host:porta/banco`) |
| `JWT_ACCESS_SECRET` | backend | Segredo do access token (64 hex, `openssl rand -hex 32`) |
| `JWT_REFRESH_SECRET` | backend | Segredo do refresh token (64 hex, diferente do access) |
| `PORT` | backend | Porta do backend (padrão `3000`) |
| `CORS_ORIGIN` | backend | Origem permitida do frontend (ex.: `http://localhost:5173`) |
| `MERCADOPAGO_ACCESS_TOKEN` | backend | Access token do Mercado Pago (`TEST-...` ou `APP_USR-...`) |
| `MERCADOPAGO_WEBHOOK_SECRET` | backend | Secret do webhook do Mercado Pago |
| `VITE_API_URL` | frontend | URL base da API (ex.: `http://localhost:3000`) |
| `ADMIN_EMAIL` | backend (seed) | E-mail do Superadmin criado no seed |
| `ADMIN_PASSWORD` | backend (seed) | Senha do Superadmin (trocar no primeiro acesso) |
| `NODE_ENV` | backend | `development` / `production` |

**Sem credencial real em `.env.example`** — só placeholders. Nunca commite
o `.env`.

## Publicação

Passo a passo completo em [`docs/publicacao.md`](docs/publicacao.md).
Resumo:

| Parte | Onde | Como |
|---|---|---|
| Frontend | **Vercel** | Importe o repo, Root Directory `delivery-pro-profissional/frontend`, `VITE_API_URL` = URL da API |
| Backend + Postgres | **Railway** (ou Render) | Serviço web a partir do repo (`backend/`) + Postgres provisionado; rode `db:migrate` e `db:seed` no primeiro deploy |
| Domínio | Vercel + Railway/Render | Frontend no domínio, API em `api.seudominio.com.br`, HTTPS automático |

## Painéis e contas demo

Guia completo de cada painel em [`docs/paineis.md`](docs/paineis.md).

Contas criadas pelo **seed** (só para desenvolvimento — troque as senhas por
variáveis de ambiente; nunca use em produção):

| Papel | E-mail | Senha |
|---|---|---|
| Cliente | `cliente@exemplo.com` | definida em `SEED_CLIENT_PASSWORD` |
| Loja | `loja@exemplo.com` | definida em `SEED_STORE_PASSWORD` |
| Entregador | `entregador@exemplo.com` | definida em `SEED_DRIVER_PASSWORD` |
| Superadmin | `admin@deliverypro.com` | definida em `ADMIN_PASSWORD` |

> As senhas demo **não** estão no código. Se as variáveis `SEED_*_PASSWORD`
> não forem definidas, o seed gera senhas aleatórias e as imprime no log
> (uma única vez). Troque a senha do Superadmin no primeiro acesso.

## Segurança

Resumo — detalhes em [`docs/seguranca.md`](docs/seguranca.md):

- **Auth:** JWT access (15 min) + refresh (7 dias, rotação, cookie `HttpOnly`).
- **Senhas:** bcrypt custo 12, mínimo 8 caracteres.
- **RBAC:** `CLIENT`, `RESTAURANT`, `DRIVER`, `SUPERADMIN` — toda rota valida
  papel e dono do recurso no servidor.
- **Rate limit:** login 5 tentativas / 15 min; demais rotas limitadas por
  usuário/IP.
- **Validação:** Zod em todas as rotas; total do pedido recalculado no
  servidor.
- **Cabeçalhos:** Helmet + CORS restrito ao domínio do frontend.
- **LGPD:** exportação e exclusão de dados, política de privacidade, aceite
  no cadastro.

## Mercado Pago

Detalhes em [`docs/mercado-pago.md`](docs/mercado-pago.md):

- Pix com QR Code + código copia-e-cola, confirmação por webhook assinado.
- **Sem credenciais, o Pix responde 503 claro** — nunca é simulado como
  aprovado.
- Dinheiro e cartão continuam sendo "na entrega" e não passam pelo gateway.
- Teste em sandbox com usuário de teste do Mercado Pago antes do lançamento.

## Testes

```bash
# Backend (Vitest — unitários e integração)
cd backend && npm test

# Frontend E2E (Playwright)
cd frontend && npx playwright test

# Cobertura
cd backend && npm run test:coverage
```

O que é testado: cálculo de total/cupom/taxa, máquina de estados do pedido,
RBAC por papel, login/refresh, webhook do Mercado Pago (mock) e o fluxo
completo (E2E): cliente pede → loja aceita → entregador entrega.

## LGPD

- Política de privacidade e termos de uso no frontend (aceite no cadastro).
- Exportação (`GET /api/auth/me/export`) e exclusão/anonimização
  (`DELETE /api/auth/me`) implementadas.
- Retenção: endereço de entrega 5 anos (fiscal); logs de auditoria 5 anos.
- Detalhes em [`docs/seguranca.md`](docs/seguranca.md#10-lgpd).

## Documentação

| Documento | Conteúdo |
|---|---|
| [`docs/AUDITORIA.md`](docs/AUDITORIA.md) | Auditoria do standalone: o que foi preservado, bugs e tabela de decisão |
| [`docs/paineis.md`](docs/paineis.md) | Guia de cada painel, fluxos e permissões |
| [`docs/publicacao.md`](docs/publicacao.md) | Publicação, domínio, HTTPS, SEO, PWA, backup e monitoramento |
| [`docs/seguranca.md`](docs/seguranca.md) | Auth, bcrypt, rate limit, RBAC, validação, segredos e LGPD |
| [`docs/mercado-pago.md`](docs/mercado-pago.md) | Credenciais, webhook, sandbox e comportamento sem credenciais |
| [`docs/api.md`](docs/api.md) | Resumo das rotas com exemplos de request/response |

## Licença

Projeto pessoal — uso livre para estudo e para o negócio do autor.
