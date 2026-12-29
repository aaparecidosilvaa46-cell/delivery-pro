# Segurança — Delivery Pro (versão profissional)

> Como a versão profissional corrige as vulnerabilidades da versão standalone.
> A lista completa de achados do original está em
> [`AUDITORIA.md`](AUDITORIA.md#3-bugs-limitações-e-vulnerabilidades).

## 1. Autenticação — JWT + refresh

- **Access token:** JWT assinado (HS256), validade curta (**15 minutos**),
  enviado no header `Authorization: Bearer <token>`. O front-end o guarda
  **em memória** (não em `localStorage`).
- **Refresh token:** JWT de longa duração (**7 dias**), guardado em cookie
  `HttpOnly`, `Secure`, `SameSite=Lax`, com `path=/api/auth/refresh`. O
  front-end nunca lê esse cookie via JS.
- **Rotação:** cada uso do refresh gera um par novo e invalida o anterior
  (tabela `refresh_tokens` com `revoked_at`). Roubo de refresh só vale até o
  próximo uso legítimo.
- **Logout:** revoga o refresh no servidor; o access expira sozinho em 15 min.
- **Troca de senha:** revoga todos os refresh tokens do usuário.
- **Sem sessão em `localStorage`:** nada de `dp_user` com o usuário inteiro —
  o erro do original (sessão eterna e copiável) não existe mais.

```
POST /api/auth/login    → { accessToken, user } + cookie refreshToken
POST /api/auth/refresh  → novo accessToken (cookie) + rotação do refresh
POST /api/auth/logout   → revoga o refresh
```

## 2. Senhas — bcrypt

- **bcrypt, custo 12.** Substitui o hash simples de 32 bits do original
  (`hash()` sem salt — reversível em segundos).
- Regras: mínimo **8 caracteres**; senha fraca comum é rejeitada (lista de
  10 mil senhas mais usadas).
- Senhas de demonstração do seed **não** são `123456`: são geradas por
  variável de ambiente e marcadas como demo.
- **Nunca** devolva hash de senha em resposta de API; nunca logue senha.
- A senha do Superadmin vem de `ADMIN_EMAIL`/`ADMIN_PASSWORD` no ambiente e
  **deve ser trocada no primeiro acesso** (a tela de troca é obrigatória
  enquanto a flag `must_change_password` estiver ativa).

## 3. Rate limit

| Rota | Limite | Janela |
|---|---|---|
| `POST /api/auth/login` | 5 tentativas | 15 min por IP + e-mail |
| `POST /api/auth/register` | 5 tentativas | 1 h por IP |
| `POST /api/auth/refresh` | 30 tentativas | 15 min por IP |
| `POST /api/payments/*` | 10 tentativas | 1 min por usuário |
| Demais rotas autenticadas | 300 requisições | 15 min por usuário |
| Demais rotas públicas | 100 requisições | 15 min por IP |

- Acima do limite: `429 Too Many Requests` com header `Retry-After`.
- Login: após 5 falhas, a conta fica bloqueada por 15 min (independente do IP).
- O original não tinha limite nenhum — a senha do Admin caía por força bruta.

## 4. RBAC (controle de acesso por papel)

- Papéis: `CLIENT`, `RESTAURANT`, `DRIVER`, `SUPERADMIN`.
- **Toda rota** declara os papéis permitidos; o middleware rejeita com `403`
  antes de qualquer lógica.
- **Escopo por dono:** restaurante só acessa a própria loja
  (`restaurant.owner_id = user.id`); entregador só as próprias entregas;
  cliente só os próprios pedidos. O teste é no servidor, não no front-end.
- O front-end esconde botões por papel, mas **nunca** é a camada de segurança
  (no original, `window.adminOk` era a única proteção).
- Aprovação: `RESTAURANT` e `DRIVER` com `approved = false` não logam
  (`403 ACCOUNT_PENDING_APPROVAL`).

## 5. Validação de entrada

- **Zod** em todas as rotas (body, query e params). Entrada inválida →
  `400` com a lista de campos e mensagens em pt-BR.
- Regras que o original não tinha e agora são validadas **no servidor**:
  - Pedido: usuário autenticado, loja aprovada e aberta, valor mínimo,
    endereço obrigatório quando `type = delivery`, sacola de uma só loja.
  - **O total é recalculado no servidor** (preço do produto + adicionais −
    cupom + taxa). O valor enviado pelo cliente é ignorado.
  - Cupom: existe, está ativo, dentro da validade, abaixo do uso máximo,
    acima do valor mínimo e (se vinculado) é daquela loja.
  - Transição de estado do pedido: só as transições do diagrama em
    [`api.md`](api.md#3-pedidos--apiorders) são aceitas; qualquer outra →
    `409 CONFLICT`.
  - Upload de imagem: tipo (`jpeg/png/webp`), tamanho máximo 5 MB.
- Saída: nunca exponha `password_hash`, segredos ou dados de outro usuário.

## 6. Helmet / CORS / cabeçalhos

- `helmet()` com CSP restritiva (sem `unsafe-inline`/`unsafe-eval` no
  front-end; imagens só de domínios permitidos).
- `CORS_ORIGIN` restrito ao domínio do frontend (nunca `*` com credenciais).
- `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`.
- Cookies de refresh: `HttpOnly`, `Secure` (sempre em produção),
  `SameSite=Lax`.
- `express.json({ limit: '1mb' })` — corpo limitado.

## 7. Segredos

- Segredos **só** em variáveis de ambiente (nunca no código, nunca no Git).
  Lista completa em [`../.env.example`](../.env.example).
- `JWT_ACCESS_SECRET` e `JWT_REFRESH_SECRET`: 64 caracteres hexadecimais,
  **diferentes entre si**, gerados com `openssl rand -hex 32`.
- `MERCADOPAGO_ACCESS_TOKEN` e `MERCADOPAGO_WEBHOOK_SECRET`: só no backend.
- O front-end só tem `VITE_API_URL` (pública por natureza).
- `.gitignore` cobre `.env`, `*.pem`, `*.key`, `node_modules/`, `dist/` e
  `coverage/`.
- Rotação: ao trocar um segredo JWT, todos os tokens antigos param de valer
  (access em até 15 min; refresh precisa ser revogado — ver rotina abaixo).

**Rotina de vazamento de segredo:**

1. Revogue o segredo no provedor (Mercado Pago / provedor de hospedagem).
2. Gere um novo e atualize a variável de ambiente.
3. Redeploy do backend.
4. Revogue os refresh tokens (`DELETE /api/admin/security/revoke-all` ou
   direto no banco: `UPDATE refresh_tokens SET revoked_at = NOW()`).
5. Avise os usuários para logarem novamente.

## 8. Pagamentos

- Pix **só** via Mercado Pago (QR Code + webhook assinado). Ver
  [`mercado-pago.md`](mercado-pago.md).
- **Nunca** simule pagamento aprovado sem credenciais: sem
  `MERCADOPAGO_ACCESS_TOKEN`, `POST /api/payments/pix` responde **503**
  (`PAYMENT_PROVIDER_UNAVAILABLE`).
- Webhook validado por assinatura HMAC (`MERCADOPAGO_WEBHOOK_SECRET`) e por
  `idempotency-key`; evento duplicado não duplica o pedido.
- Valores em **centavos** (inteiro) no banco — nunca `float` para dinheiro.

## 9. Auditoria e logs

- Tabela `audit_logs`: `actor_id`, `action`, `entity`, `entity_id`,
  `metadata` (JSON), `created_at`. Registra: login, aprovação/bloqueio,
  mudança de status de pedido, criação/edição de cupom/banner, repasse,
  troca de senha, alteração de configuração.
- Logs de aplicação sem dados sensíveis (nunca senha, token, CPF, chave Pix
  completa — mascareie: `sm***@pix.com`).
- Retenção: logs de auditoria **não** são apagados por rotina; logs de
  aplicação do provedor seguem a retenção do plano.

## 10. LGPD

- **Base legal:** execução do contrato (pedido/entrega) + consentimento para
  marketing (banner/cupom por e-mail — opt-in explícito, nunca pré-marcado).
- **Dados coletados:** nome, e-mail, senha (hash), endereço de entrega,
  telefone (opcional), chave Pix (loja/entregador). Nada além do necessário.
- **Direitos do titular** (implementados):
  - Exportação: `GET /api/auth/me/export` — JSON com todos os dados do usuário.
  - Exclusão: `DELETE /api/auth/me` — anonimiza o usuário (nome/e-mail
    substituídos) e mantém pedidos/financeiro anonimizados por obrigação
    fiscal; revoga tokens e apaga endereço.
  - Correção: `PATCH /api/auth/me`.
- **Política de privacidade e termos de uso:** páginas públicas no frontend,
  com versão e data; o cadastro exige aceite explícito.
- **Retenção:** endereço de entrega, 5 anos (fiscal); logs de auditoria,
  5 anos; dados de conta excluída, anonimizados em até 30 dias.
- **Incidente:** em caso de vazamento, notificar a ANPD e os titulares em até
  72 h (procedimento do responsável pela plataforma).
- **Cookies:** só o cookie de refresh (essencial). Nada de rastreamento de
  terceiros sem consentimento.

## 11. Backup e recuperação

- Backup automático do Postgres pelo provedor + dump semanal manual — ver
  [`publicacao.md`](publicacao.md#8-backup-do-banco).
- Teste de restauração **1 vez por trimestre** em staging.
- Em caso de comprometimento do banco: rode a rotina de vazamento de segredo
  (§ 7), force troca de senha de todos os usuários
  (`must_change_password = true`) e avalie a notificação LGPD (§ 10).

## 12. Checklist de segurança antes de cada deploy

- [ ] Nenhum segredo no diff (`git diff` revisado; `gitleaks` no CI, se ativo)
- [ ] `npm audit` sem vulnerabilidade crítica
- [ ] `CORS_ORIGIN` aponta só para o domínio do frontend
- [ ] Cookies de refresh com `Secure` em produção
- [ ] Rate limit ativo nas rotas de auth e pagamento
- [ ] Seed **não** recria contas demo em produção
