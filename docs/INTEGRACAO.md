# Integração frontend ↔ backend — cross-check do coordenador

Data: 29/12/2026. Após backend, frontend e docs prontos em paralelo, o coordenador
conferiu as rotas e corrigiu as divergências abaixo. A API canônica continua
sendo a fonte de verdade; a camada de compatibilidade só traduz o formato
do app original (valores em reais, status em português, rotas `/stores`).

## Divergências encontradas e corrigidas

| # | Divergência | Correção |
|---|---|---|
| 1 | Frontend chama `POST /auth/forgot-password`; backend tinha só `/auth/forgot` | Alias em `backend/src/routes/compat.ts` |
| 2 | Frontend chama `GET /categories`, `GET /banners`, `GET /coupons/validate?code=` | Rotas públicas adicionadas na compat |
| 3 | Frontend chama `GET /orders/mine`, `POST /orders/:id/rate` | Adicionados na compat (rate cria/atualiza `Review`) |
| 4 | Frontend usa status em português (`aguardando_loja`, `aceito`, `pronto_coleta`...); backend usa enum em inglês com transições estritas | `PATCH /orders/:id/status` na compat traduz e avança passo a passo pelos estados intermediários |
| 5 | Frontend cria pedido com `qty`, `addons:[nomes]`, `type:'entrega'`, `pay:'Pix'`, endereço string; backend espera `quantity`, `addonId`, `DELIVERY`, `PIX` | `POST /orders` na compat traduz os dois formatos e chama o serviço canônico (preço recalculado no servidor) |
| 6 | Frontend usa `GET /restaurants` (array, com produtos, valores em reais) e `PATCH /restaurants/:id`; backend devolve paginado em centavos e só `PUT` | `GET /restaurants`, `GET /restaurants/:id` e `PATCH /restaurants/:id` traduzidos na compat |
| 7 | Frontend usa `/stores/:id/orders` e `/stores/:id/products`; backend só tinha `/restaurants` | Router de restaurantes montado também em `/api/stores`; produtos da loja traduzidos na compat |
| 8 | Frontend usa `POST /driver/online`, `GET /driver/orders`, `POST /driver/orders/:id/accept`; backend tinha `PATCH /online` e `/offers/:id/accept` | Aliases na compat |
| 9 | Frontend usa `POST /admin/restaurants/:id/approve` com `{approved}`, `GET/POST /admin/coupons`, `PUT /admin/banners`, `GET /admin/drivers`, `GET /admin/customers`; backend tinha `PATCH .../approve|block` separados e sem essas rotas | Aliases na compat |
| 10 | Frontend espera `GET /admin/stats` com `{stores, customers, drivers, orders, pending, revenue, commissions}` em reais | Rota traduzida na compat (a canônica devolve centavos e outros nomes) |
| 11 | Frontend cadastra com papel `cliente`/`loja`/`entregador` e espera tokens no cadastro; backend só aceitava `CUSTOMER`/`RESTAURANT_OWNER`/`DRIVER` e o cadastro não devolvia tokens | `POST /auth/register` e `POST /auth/login` na compat traduzem papéis e devolvem usuário + tokens |
| 12 | `docker-compose.yml` assumia `frontend/Dockerfile` que não existia; `VITE_API_URL` estava sem `/api` | Criados `frontend/Dockerfile` (build Node + Nginx) e `frontend/nginx.conf`; corrigido `VITE_API_URL=http://localhost:3000/api` e porta `5173:80` |
| 13 | Havia um `backend/.env` (cópia do exemplo, só placeholders) | Removido — o ZIP não contém nenhum `.env` |

## Verificado após as correções

- `backend: npm run build` (tsc) — passou, zero erros.
- `backend: npm test` — 17 passed, 4 skipped (testes de API pulam sem `TEST_DATABASE_URL`).
- `frontend: npm run build` — passou (`✓ built in 2.82s`).
- `docker-compose.yml` — YAML válido (Docker não está disponível neste ambiente, então `docker compose up` não foi executado).
- Nenhum `.env` no projeto; grep por tokens reais (`APP_USR-`, `TEST-` com valor, `sk_live`) só encontra menções documentais em `docs/`.

## Limites conhecidos (não escondidos)

- A integração frontend ↔ backend **não foi testada de ponta a ponta contra um Postgres real**: não há Postgres nem Docker neste ambiente. Os testes de API do backend pulam sem `TEST_DATABASE_URL` e o seed nunca foi executado aqui. Antes de publicar, rode `docker compose up --build` (ou Postgres local + `npm run db:migrate` + `npm run db:seed`) e faça um pedido de teste completo.
- O frontend cai em **modo demonstração** quando a API está fora do ar — é intencional e marcado na tela, mas não é o sistema real funcionando.
- Mercado Pago: sem credenciais, o checkout devolve 503 claro e nunca simula pagamento aprovado; o webhook precisa de URL pública.
- O contato comercial do frontend não tem endpoint no backend (só confirmação local documentada).
- Relatório de pedidos por dia da loja é derivado dos pedidos em memória no frontend; com a API, o ideal é vir de `/stores/:id/reports` (não implementado).
