# Auditoria — Delivery Pro (versão standalone) → versão profissional

> **Escopo:** auditoria do projeto original em `../delivery-pro/` (código standalone:
> `index.html`, `css/style.css`, `js/app.js`, `README.md`, `.gitignore`).
> **Data:** 29/12/2026.
> **Objetivo:** registrar o que funciona e deve ser preservado, os bugs, limitações e
> vulnerabilidades do original, e decidir o que foi reaproveitado, corrigido ou
> substituído na versão profissional (`delivery-pro-profissional/`).

---

## 1. Estrutura do projeto original

| Arquivo | Linhas | Papel |
|---|---|---|
| `index.html` | ~93 | SPA de página única: topo, navegação de painéis, 7 views (home, loja, sacola, pedidos, favoritos, entregador, admin), modal e toast |
| `js/app.js` | 269 | Toda a lógica: seed, auth, home/loja, sacola/checkout, pedidos, logo/banner, entregador, admin, modal/init |
| `css/style.css` | 68 | Todo o visual (gradiente vermelho-laranja, mobile-first, `max-width: 1000px`) |
| `README.md` | ~90 | Documentação do standalone, contas de exemplo e limites |
| `.gitignore` | 4 | `node_modules/`, `.DS_Store`, `*.log`, `delivery-pro.zip` |

**Arquitetura:** sem build, sem servidor, sem dependências. O "banco" é o
`localStorage` do navegador, sob a chave `deliverypro_v1`; a sessão fica em
`dp_user`. Não há backend, API, testes, nem variáveis de ambiente.

**Dados de exemplo (seed):** 8 categorias, 2 restaurantes
(Casa do Smash — inclui o **Smash Duplo da Casa, R$ 33,90**, com adicional de
bacon — e Pizzaria do Bairro), 1 entregador (Carlos Entregador), 1 cupom
(`BEMVINDO10` = −10%), 1 banner promocional e taxa de entrega padrão de R$ 5,00.

**Contas de exemplo (senha `123456`):**

| Papel | E-mail |
|---|---|
| Cliente | `cliente@exemplo.com` |
| Loja | `loja@exemplo.com` |
| Entregador | `entregador@exemplo.com` |
| Admin | sem conta: a senha é criada no primeiro acesso (8+ caracteres) |

---

## 2. Funcionalidades que funcionam e DEVEM ser preservadas

### 2.1 Painéis

| Painel | O que faz no original | Preservar na versão profissional |
|---|---|---|
| **Cliente e Loja (juntos)** | Troca "Sou cliente / Sou estabelecimento" na mesma tela; home com busca, categorias, banners e lista de lojas | Sim — mesma navegação, com papéis separados no backend (RBAC) |
| **Entregador (separado)** | Login próprio; online/offline; ofertas abertas; aceitar entrega; confirmar coleta; confirmar entrega; ganhos e histórico | Sim — mesma jornada, com os 9 estados do pedido |
| **Admin ("Gerenciar tudo")** | Senha própria; abas pedidos, lojas, entregadores, cupons, financeiro, banners e config; aprovar/bloquear lojas e entregadores; logs | Sim — vira o Superadmin, com as mesmas abas + gestão de usuários |

### 2.2 Cliente

- Busca por restaurante ou prato + filtro por categoria.
- Página da loja com banner, logo, descrição, chave Pix, taxa e valor mínimo.
- Cardápio com produtos, descrição, foto, adicionais (ex.: bacon +R$ 5,00) e
  pausa/ativação de produto.
- Favoritos (coração) por loja.
- Avaliação do pedido entregue (1 a 5 estrelas).
- Histórico de pedidos ("Meus pedidos").

### 2.3 Sacola e checkout

- Sacola com quantidade, remoção de item e contador no topo.
- Cupom de desconto (`BEMVINDO10` = −10% do subtotal), aplicado por código digitado.
- Taxa de entrega (R$ 5,00 por padrão, configurável) — **só cobrada na entrega**;
  retirada não paga taxa.
- Entrega ou retirada no local.
- Pagamento: **Pix** (chave Pix da loja, com confirmação manual pela loja),
  **dinheiro** na entrega e **cartão** na entrega.
- Total detalhado: subtotal − desconto + taxa.

### 2.4 Fluxo de pedido

Estados no original (pt-BR, em texto livre):

```
Aguardando loja → Aceito → Preparando → Pronto para coleta
→ A caminho (entregador aceitou) → Entregue
Recusado (a loja pode recusar enquanto aguarda)
```

- A loja avança o pedido no próprio painel ("Minha loja") e o admin também
  pode avançar qualquer pedido.
- O entregador vê apenas pedidos `Pronto para coleta` sem entregador, aceita a
  oferta e confirma coleta e entrega.
- Ganhos do entregador: **R$ 5,00 fixos por entrega concluída** (regra simples;
  na versão profissional vira repasse configurável — ver § 5).
- Log de ações (criação de pedido, mudança de status, aprovações) com data/hora.

### 2.5 Logo e banner por loja

- Upload de foto própria (logo e banner) ou imagem pronta (Unsplash).
- Logo redonda no card, na loja, nos pedidos e nas entregas; banner como capa larga.
- Loja sem imagem usa **iniciais do nome + cor** como fallback (nunca fica quebrada).
- Admin lista lojas sem logo/banner.
- A loja edita nome, chave Pix e descrição no mesmo modal.

### 2.6 Aprovação

- Cadastro de loja e de entregador nasce **pendente** (`approved: false`); só
  entra em operação depois que o Admin aprova.
- Cliente cadastra e usa na hora, sem aprovação.
- Bloqueio pelo Admin impede login de loja/entregador.

---

## 3. Bugs, limitações e vulnerabilidades

### 3.1 Críticos

| # | Achado | Onde | Impacto |
|---|---|---|---|
| C1 | **Senha com hash simples não criptográfico.** `hash()` é um checksum de 32 bits (`h = h*31 + charCode`, sem salt). Qualquer pessoa que leia o `localStorage` reverte/brute-força a senha em segundos; colisões são triviais. A senha do Admin usa o mesmo hash. | `js/app.js` — `hash()`, `doLogin`, `createAdmin`, `adminLogin` | **CRÍTICO** — credenciais de demonstração (`123456`) e do Admin são efetivamente texto claro |
| C2 | **localStorage como banco.** Todos os dados vivem num único JSON no navegador de quem abriu a página. Não há compartilhamento entre aparelhos, nem tempo real: cliente, loja e entregador em celulares diferentes **não veem os mesmos pedidos**. Apagar os dados do navegador apaga tudo (pedidos, lojas, aprovações). | `js/app.js` — `KEY='deliverypro_v1'`, `save()` | **CRÍTICO** — o sistema não funciona como negócio real multiusuário |
| C3 | **Sem isolamento real entre lojas no cliente.** Qualquer usuário logado (ou nem logado) pode chamar as funções globais no console (`editLogoBanner`, `approveRest`, `setOrderStatus`, `saveConfig`…) e alterar qualquer loja, pedido ou configuração. A "proteção" do Admin é só uma flag em memória (`window.adminOk`). | `js/app.js` — todas as funções são globais; `renderAdmin` | **CRÍTICO** — não há autorização; o front-end confia em si mesmo |
| C4 | **Sem validação de servidor — preços e cupons confiáveis no cliente.** O total do pedido, o desconto do cupom e a taxa são calculados no navegador e gravados como verdade. Um cliente pode editar o `localStorage` e criar um pedido de R$ 0,01, ou inventar um cupom de 100%. | `js/app.js` — `renderBag`, `placeOrder` | **CRÍTICO** — fraude direta no valor cobrado |
| C5 | **Pix sem gateway, confirmação manual.** O cliente paga na chave Pix da loja e a loja "confirma" no painel — sem comprovante, sem conciliação, sem prova de pagamento. Não há como saber se o Pix foi pago, nem de quanto. | `js/app.js` — `renderBag` (`pixInfo`), `placeOrder` | **CRÍTICO** — perda de receita e disputas sem evidência |

### 3.2 Altos

| # | Achado | Onde | Impacto |
|---|---|---|---|
| A1 | **Sessão sem expiração nem invalidação.** `dp_user` fica no `localStorage` para sempre; não há logout por inatividade, nem revogação. Quem copia o `localStorage` assume a conta. | `js/app.js` — `setUser`, `currentUser` | Alto — sequestro de sessão trivial |
| A2 | **Sem rate limit / proteção contra força bruta.** Login e criação de senha do Admin podem ser tentados sem limite, sem bloqueio e sem captcha. | `js/app.js` — `doLogin`, `adminLogin` | Alto — combinado com C1, a senha do Admin cai por força bruta |
| A3 | **Pedido sem dono nem validação de estado.** `placeOrder` aceita pedido sem usuário logado (`client: 'Cliente'`), sem endereço obrigatório na entrega, sem valor mínimo da loja e sem checar se a loja está aberta/aprovada. O cliente pode pedir de loja fechada ou bloqueada. | `js/app.js` — `placeOrder`, `renderHome` | Alto — pedidos inválidos entram no fluxo |
| A4 | **Transição de estado sem máquina de estados.** Qualquer status pode ser gravado por qualquer função; não há validação de sequência (ex.: `driverDelivered` marca `Entregue` sem passar por coleta; `setOrderStatus` aceita qualquer texto). Não há registro de quem mudou o quê nem quando. | `js/app.js` — `setOrderStatus`, `driverAdvance`, `driverDelivered` | Alto — pedidos pulam etapas; auditoria impossível |
| A5 | **Regras de negócio espalhadas e duplicadas.** O cálculo de desconto/taxa existe em dois lugares (`renderBag` e `placeOrder`) e pode divergir; o valor do repasse (R$ 5,00) está fixo no código; o botão "Registrar repasse" do Admin é só um `alert` — não registra nada. | `js/app.js` — `renderBag`, `placeOrder`, `driverDelivered`, `renderAdmin` (financeiro) | Alto — divergência de valores e financeiro fictício |
| A6 | **Imagens externas sem fallback confiável.** Fotos de produtos vêm do Unsplash por URL; se a URL cair, a imagem some (só há `onerror` para esconder o `<img>`). Uploads de logo/banner viram `data:` base64 dentro do JSON do `localStorage` — estouram a cota (~5 MB) com poucas fotos e corrompem o "banco". | `js/app.js` — `seed`, `uploadImg`, `presetImg`; `index.html` | Alto — quebra visual e risco de perda total dos dados |
| A7 | **XSS parcial.** A maioria dos textos passa por `esc()`, mas `esc()` não escapa apóstrofo (`'`) nem crase, e vários valores são interpolados dentro de atributos/`onclick` com aspas simples (ex.: `onclick="openStore('${r.id}')"`). Nome de loja/produto com `'` quebra o HTML e permite injeção de atributo/evento. | `js/app.js` — `esc()`, `renderHome`, `openStore`, `orderCard` | Alto — injeção de HTML/JS via nome de loja ou produto |

### 3.3 Médios

| # | Achado | Onde | Impacto |
|---|---|---|---|
| M1 | **Sem testes.** Nenhum teste automatizado (unitário, integração ou E2E). Regressões só aparecem em uso. | projeto inteiro | Médio |
| M2 | **Sem `.env` / gestão de segredos.** Não há segredo nenhum no original — mas também não há lugar para ele: quando o projeto ganhar servidor, chaves (JWT, Mercado Pago) não podem ir para o código. | — | Médio |
| M3 | **Sem LGPD / termos / privacidade.** Não há consentimento, política de privacidade, exportação nem exclusão de dados pessoais (nome, e-mail, endereço, Pix). | projeto inteiro | Médio — risco legal ao operar com dados reais |
| M4 | **Sem acessibilidade nem SEO.** Sem `lang` além do básico, sem `alt` consistente, sem títulos por view, sem meta description; botões são `div`/`span` com `onclick` em vários pontos. | `index.html`, `css/style.css` | Médio |
| M5 | **Sacola não persiste e não é por loja.** A sacola vive só em memória (`bag=[]`): recarregar a página esvazia tudo. Misturar produtos de duas lojas no mesmo pedido é possível na prática (o pedido usa só `bag[0].rid`). | `js/app.js` — `bag`, `placeOrder` | Médio — perda de venda e pedido com itens de lojas diferentes |
| M6 | **Cupom sem regras.** Não há validade, uso máximo, valor mínimo nem vínculo com loja; o mesmo cupom vale para qualquer pedido, para sempre, e o desconto é recalculado na tela — o valor final pode diferir do exibido. | `js/app.js` — `renderBag`, `placeOrder`, `addCoupon` | Médio |
| M7 | **Sem paginação, busca no servidor ou limite de logs.** `db.logs` cresce sem limite dentro do JSON; listas renderizam tudo de uma vez. | `js/app.js` — `log()`, `renderOrders`, `renderAdmin` | Médio — degradação com o uso |
| M8 | **Entregador: `driverAdvance` não faz nada útil.** "Confirmar coleta" só regrava `A caminho` (o status já era esse ao aceitar). Não há distinção entre "a caminho da loja" e "a caminho do cliente". | `js/app.js` — `driverAdvance` | Médio — fluxo do entregador confuso |
| M9 | **Erros silenciosos / sem feedback.** `try/catch` no carregamento do `localStorage` descarta dados corrompidos e recria o seed sem avisar; `placeOrder` não valida nada e falha em silêncio. | `js/app.js` — init, `placeOrder` | Médio — perda de dados sem aviso |
| M10 | **Sem versionamento de dados nem migração.** Se o formato do seed mudar, o `localStorage` antigo é descartado inteiro (`if(!db.restaurants) db=seed()`). | `js/app.js` — init | Médio |

### 3.4 Baixos

| # | Achado | Onde | Impacto |
|---|---|---|---|
| B1 | `uid()` usa `Date.now()` + `Math.random()` — colisão possível em rajada. | `js/app.js` — `uid()` | Baixo |
| B2 | Número do pedido (`DP-######`) é aleatório, sem unicidade garantida. | `js/app.js` — `placeOrder` | Baixo |
| B3 | Horários como string localizada (`toLocaleString('pt-BR')`) — não ordenam nem comparam bem. | `js/app.js` — `seed`, `log`, `placeOrder` | Baixo |
| B4 | Senha mínima de 6 caracteres no cadastro; sem regra de força. | `js/app.js` — `doRegister` | Baixo |
| B5 | O Admin vê a senha de exemplo e as contas de exemplo no próprio modal de login — credenciais de demonstração expostas na interface. | `js/app.js` — `openAuth` | Baixo |

---

## 4. O que NÃO foi preservado (decisões conscientes)

- **Dados de exemplo com senha `123456`** — não entram na versão profissional.
  O seed novo usa contas demo com senhas fortes geradas por variável de ambiente
  e marcadas como demonstração (ver `README.md` — "Painéis e contas demo").
- **Chave `deliverypro_v1` / `dp_user` no `localStorage`** — substituída por
  Postgres + JWT (access curto + refresh). O front-end guarda só o token de
  acesso em memória e o refresh em cookie `HttpOnly`.
- **Pix "pague na chave e avise"** — substituído por Mercado Pago (Pix com QR
  Code + webhook). Sem credenciais do Mercado Pago, o pagamento Pix responde
  **503 claro** e nunca é simulado como aprovado (ver `docs/mercado-pago.md`).
- **Repasse fixo de R$ 5,00 e botão de repasse que só dá `alert`** — substituído
  por repasse configurável por restaurante e registro real de repasse no
  financeiro do Admin.

---

## 5. Tabela de decisão — reaproveitado, corrigido ou substituído

| Item (original) | Decisão | Na versão profissional |
|---|---|---|
| Painéis Cliente/Loja, Entregador, Admin | **Reaproveitado** | Mesma navegação e jornadas; papéis viram RBAC no backend (`docs/paineis.md`) |
| Sacola, cupom `BEMVINDO10` (−10%), taxa, entrega/retirada | **Reaproveitado** | Mesmas regras; cálculo refeito **no servidor** |
| Pix / dinheiro / cartão na entrega | **Reaproveitado** | Dinheiro e cartão continuam "na entrega"; Pix vira Mercado Pago |
| Fluxo de pedido (aceitar → preparar → pronto → coleta → entregue) | **Reaproveitado** | Vira máquina de estados com 9 estados (ver `docs/api.md`) |
| Logo/banner por loja, com iniciais como fallback | **Reaproveitado** | Upload real (armazenamento de arquivos) + fallback de iniciais mantido |
| Aprovação de loja/entregador pelo Admin | **Reaproveitado** | Mesmo fluxo, com auditoria de quem aprovou |
| Avaliação ⭐, favoritos, histórico, busca, categorias | **Reaproveitado** | Mesmas funcionalidades, persistidas no Postgres |
| Hash simples de senha (`hash()`) | **Substituído** | bcrypt (custo 12) + JWT access/refresh (`docs/seguranca.md`) |
| localStorage como banco | **Substituído** | Postgres 16 + Prisma/migrations + seed (`README.md`) |
| Autorização por flag em memória (`window.adminOk`) | **Substituído** | RBAC por papel no backend, em toda rota |
| Cálculo de total/cupom no cliente | **Corrigido** | Servidor recalcula tudo; front-end só exibe |
| Pix com confirmação manual | **Substituído** | Mercado Pago + webhook; sem credenciais → 503 (`docs/mercado-pago.md`) |
| Status em texto livre, sem validação | **Corrigido** | Enum de 9 estados + transições validadas no servidor |
| Pedido sem dono, sem endereço, sem valor mínimo | **Corrigido** | Validação com Zod no servidor; pedido exige usuário, endereço (entrega) e valor mínimo |
| Sacola só em memória, misturando lojas | **Corrigido** | Sacola por restaurante; pedido de uma loja por vez |
| `driverAdvance` sem efeito | **Corrigido** | Estados separados: `WAITING_DRIVER` → `OUT_FOR_DELIVERY` |
| Imagens externas sem fallback / base64 no JSON | **Corrigido** | Upload para storage + URL servida; fallback de iniciais; `onerror` com placeholder local |
| Logs sem limite, sem autor | **Corrigido** | Tabela de auditoria com autor, ação e `createdAt`; paginação |
| Sem testes | **Corrigido** | Vitest (backend) + Playwright (E2E) — ver `README.md` |
| Sem `.env`/segredos | **Corrigido** | `.env.example` com todas as variáveis; segredos só em ambiente |
| Sem LGPD/termos | **Corrigido** | Política de privacidade, consentimento, exportação e exclusão (`docs/seguranca.md`) |
| Sem SEO/PWA | **Corrigido** | Meta tags, `manifest.webmanifest`, service worker (ver `docs/publicacao.md`) |
| Visual vermelho-laranja, mobile-first | **Reaproveitado** | Mesma identidade visual no novo front-end (React + Vite) |

---

## 6. Correspondência de estados (original → profissional)

| Original (texto livre) | Profissional (enum) |
|---|---|
| `Aguardando loja` | `RECEIVED` |
| — (novo: aguardando confirmação do pagamento Pix) | `AWAITING_CONFIRMATION` |
| `Aceito` | `ACCEPTED` |
| `Preparando` | `PREPARING` |
| `Pronto para coleta` | `READY_PICKUP` |
| — (novo: pronto, aguardando entregador aceitar) | `WAITING_DRIVER` |
| `A caminho` | `OUT_FOR_DELIVERY` |
| `Entregue` | `DELIVERED` |
| `Recusado` | `CANCELLED` |

> O original não distinguia "pronto aguardando entregador" de "entregador a
> caminho", nem tinha estado de pagamento. Os dois estados novos cobrem essas
> lacunas sem mudar a jornada que o usuário já conhece.

---

## 7. Riscos residuais (pós-migração)

1. **Migração de dados do standalone não é automática.** Os dados do
   `localStorage` de cada usuário não migram para o Postgres — cada loja precisa
   se recadastrar na versão profissional (o seed recria só os 2 restaurantes de
   exemplo).
2. **Mercado Pago em sandbox ≠ produção.** O fluxo de webhook precisa ser
   validado em produção com uma compra real de valor baixo antes do lançamento.
3. **Upload de imagens** precisa de limite de tamanho/tipo e antivírus no
   storage em produção (o original aceitava qualquer arquivo).

---

*Auditoria feita a partir da leitura integral de `index.html`, `js/app.js`,
`css/style.css` e `README.md` do projeto original. Nenhum arquivo do original
foi alterado.*
