# Publicação — como colocar o Delivery Pro no ar

> Passo a passo de publicação da versão profissional. Arquitetura alvo:
> **frontend na Vercel** + **backend + Postgres na Railway ou na Render**.
> Para rodar localmente, veja o [README](../README.md).

## 1. Antes de publicar (checklist)

- [ ] `.env` do backend preenchido (copie de `.env.example` — nunca commite o `.env`)
- [ ] `JWT_ACCESS_SECRET` e `JWT_REFRESH_SECRET` gerados com 64 caracteres
      hexadecimais (`openssl rand -hex 32`)
- [ ] Credenciais do Mercado Pago criadas (sandbox para testar, produção para
      lançar) — ver [`mercado-pago.md`](mercado-pago.md)
- [ ] Senha do Superadmin definida por variável de ambiente e trocada no
      primeiro acesso
- [ ] `npm run build` passa no backend e no frontend
- [ ] Testes passam (`npm test` no backend; E2E no frontend)
- [ ] Seed executado em staging e conferido (2 restaurantes de exemplo,
      cupom `BEMVINDO10`, contas demo)

---

## 2. Banco de dados (Postgres)

### Opção A — Railway (recomendado)

1. Em <https://railway.app> → **New Project** → **Provision PostgreSQL**.
2. Na aba **Variables** do Postgres, copie a `DATABASE_URL` (formato
   `postgresql://usuario:senha@host:porta/banco`).
3. Use essa `DATABASE_URL` como variável do serviço do backend (abaixo).

### Opção B — Render

1. Em <https://render.com> → **New +** → **PostgreSQL** → escolha o plano
   (o gratuito expira em 90 dias; para produção use o pago mais barato).
2. Copie a **Internal Database URL** para usar no backend (mesma região) e a
   **External Database URL** para rodar migrations da sua máquina, se precisar.

### Opção C — Neon / Supabase (Postgres gerenciado)

Qualquer Postgres 16+ com `DATABASE_URL` funciona. Prefira um provedor com
backup automático e point-in-time recovery (PITR) para produção.

> **Nunca** exponha o Postgres na internet sem senha forte e sem restringir o
> acesso por IP/rede. No Railway/Render o banco fica na rede interna do
> projeto por padrão — mantenha assim.

---

## 3. Backend (Railway ou Render)

### Railway

1. **New Project** → **Deploy from GitHub repo** → escolha o repositório
   `delivery-pro` → selecione a pasta `delivery-pro-profissional/backend`
   (ou o repositório inteiro, com Root Directory `backend`).
2. Em **Variables**, preencha (valores de `.env.example`):
   `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PORT`,
   `CORS_ORIGIN`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. **Deploy.** Ao final do primeiro deploy, rode as migrations e o seed:
   - Railway: aba **Deployments** → **Run Command**, ou via CLI:
     ```bash
     railway run npm run db:migrate
     railway run npm run db:seed
     ```
4. Anote a URL pública do backend, ex.:
   `https://delivery-pro-backend.up.railway.app`.

### Render

1. **New +** → **Web Service** → conecte o repositório → **Root Directory**:
   `delivery-pro-profissional/backend`.
2. **Build Command:** `npm ci && npm run build`
   **Start Command:** `npm run start`
3. Em **Environment**, preencha as mesmas variáveis do passo anterior.
4. **Create Web Service** → após o deploy, rode migrations/seed no **Shell**
   da Render:
   ```bash
   npm run db:migrate && npm run db:seed
   ```
5. Anote a URL, ex.: `https://delivery-pro-backend.onrender.com`.

> **Plano gratuito da Render:** o serviço "dorme" após inatividade e demora
> ~1 min para acordar na primeira requisição. Para produção, use o plano pago
> (a partir de ~US$ 7/mês) para não ter cold start.

---

## 4. Frontend (Vercel)

1. Em <https://vercel.com> → **Add New** → **Project** → importe o repositório
   `delivery-pro`.
2. **Root Directory:** `delivery-pro-profissional/frontend`.
3. **Framework Preset:** Vite (detectado automaticamente).
4. **Build Command:** `npm run build` · **Output Directory:** `dist`.
5. Em **Environment Variables**, preencha:
   - `VITE_API_URL` = URL pública do backend (ex.:
     `https://delivery-pro-backend.up.railway.app`)
6. **Deploy.** Você recebe uma URL, ex.: `https://delivery-pro.vercel.app`.
7. Volte no backend e ajuste `CORS_ORIGIN` para a URL da Vercel
   (ex.: `https://delivery-pro.vercel.app`) e faça redeploy do backend.

> O frontend é estático: não há segredo nele. `VITE_API_URL` é pública por
> natureza (vai para o bundle JS). Nunca coloque token, senha ou chave do
> Mercado Pago em variável `VITE_*`.

---

## 5. Domínio próprio e HTTPS

1. Compre/aponte o domínio (ex.: `deliverypro.com.br`) no registrador.
2. **Frontend (Vercel):** Project → **Settings** → **Domains** → adicione o
   domínio → copie os registros DNS indicados (A/CNAME) para o registrador.
   A Vercel emite o certificado HTTPS automaticamente (Let's Encrypt).
3. **Backend:** use um subdomínio, ex.: `api.deliverypro.com.br`.
   - Railway: Service → **Settings** → **Networking** → **Custom Domain**.
   - Render: Service → **Settings** → **Custom Domain**.
   - Aponte o CNAME indicado e aguarde o certificado.
4. Atualize `CORS_ORIGIN` com o domínio do frontend e `VITE_API_URL` com o
   domínio da API, e faça redeploy dos dois.
5. Confira: frontend em `https://deliverypro.com.br`, API em
   `https://api.deliverypro.com.br/api/health` (ou endpoint de health do
   backend).

---

## 6. SEO

- `title`, `meta description` e Open Graph por página (home, loja, checkout)
  no `frontend/index.html` e nas rotas.
- `robots.txt` e `sitemap.xml` servidos pelo frontend (lojas públicas entram
  no sitemap).
- Dados estruturados `Restaurant`/`Menu` (schema.org) na página da loja.
- URLs amigáveis: `/loja/:slug` em vez de `/loja?id=...`.
- Imagens com `alt` e `width/height` para não deslocar o layout (CLS).

---

## 7. PWA (instalável no celular)

- `manifest.webmanifest` com nome, ícones (192/512 px), cores da marca
  (`#ea1d2c`) e `display: standalone`.
- Service worker com cache do shell do app (não de dados de pedidos).
- `theme-color` no HTML.
- Depois do deploy, teste "Adicionar à tela inicial" no Android/iOS e confira
  no Lighthouse (PWA ≥ 90).

---

## 8. Backup do banco

| Camada | O que fazer | Frequência |
|---|---|---|
| Provedor (Railway/Render/Neon) | Ative o backup automático / PITR do plano | Contínuo (do provedor) |
| Dump manual | `pg_dump "$DATABASE_URL" -Fc -f backup-$(date +%F).dump` | Semanal (guarde fora do provedor) |
| Antes de cada deploy com migration | Dump manual + `npm run db:migrate` em staging primeiro | Sempre |

**Restaurar (teste ao menos 1 vez por trimestre):**

```bash
pg_restore -d "$DATABASE_URL" -c backup-2026-12-29.dump
```

> Nunca restaure um backup em produção sem antes validar num banco de
> staging: `pg_restore` com `-c` apaga os dados atuais.

---

## 9. Monitoramento

| O que observar | Ferramenta sugerida |
|---|---|
| Uptime da API e do frontend | UptimeRobot / Better Stack (ping em `/api/health` a cada 5 min) |
| Erros do backend (5xx, exceções) | Sentry (DSN por variável de ambiente) |
| Logs | Logs do Railway/Render (retenção curta) + exportação para o provedor de logs se precisar de histórico |
| Uso do banco (conexões, tamanho) | Painel do provedor do Postgres + alerta de 80% de disco |
| Webhook do Mercado Pago | Painel do Mercado Pago → Webhooks + logs do backend (`payment.*`) |
| Performance | Lighthouse (frontend) + tempo de resposta da API no painel do provedor |

**Alertas mínimos:** API fora do ar, taxa de erro 5xx > 1% em 10 min, webhook
do Mercado Pago falhando, disco do banco > 80%.

---

## 10. Rotina de deploy (resumo)

```bash
# 1. Testes locais
npm test                 # backend
npm run build            # backend + frontend

# 2. Push para a branch main
git push origin main

# 3. O deploy é automático (Vercel + Railway/Render por GitHub)
# 4. Se houver migration nova:
railway run npm run db:migrate        # ou Shell da Render
# 5. Conferir
curl https://api.deliverypro.com.br/api/health
# 6. Smoke test: abrir o site, logar como demo, criar um pedido
```

> Deploy com migration que **remove** coluna/tabela: faça em dois passos
> (1º deploy só com código compatível com o banco antigo; 2º deploy com a
> migration destrutiva) para não derrubar a versão em produção.
