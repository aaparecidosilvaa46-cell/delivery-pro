# Painéis — guia de cada painel do Delivery Pro

> Visão geral dos quatro painéis da versão profissional, com fluxos e permissões.
> A auditoria do que mudou em relação à versão standalone está em
> [`AUDITORIA.md`](AUDITORIA.md). O contrato da API está em [`api.md`](api.md).

## Papéis e acesso

| Papel | Quem é | Como entra | Painel |
|---|---|---|---|
| **Cliente** (`CLIENT`) | Quem pede comida | Cadastro livre (e-mail + senha) | Cliente |
| **Restaurante** (`RESTAURANT`) | Dono/gerente de uma loja | Cadastro → **aguarda aprovação** do Superadmin | Restaurante |
| **Entregador** (`DRIVER`) | Quem entrega | Cadastro → **aguarda aprovação** do Superadmin | Entregador |
| **Superadmin** (`SUPERADMIN`) | Dono da plataforma | Conta criada no seed / por outro Superadmin | Superadmin ("Gerenciar tudo") |

Regras gerais:

- Cadastro de restaurante e de entregador nasce **pendente**; sem aprovação, o
  login é bloqueado com a mensagem "Cadastro aguardando aprovação".
- Cliente cadastra e usa na hora, sem aprovação.
- Cada papel só vê as rotas do seu painel (RBAC no backend — ver
  [`seguranca.md`](seguranca.md)). O front-end esconde o que o papel não pode
  usar, mas **é o backend que bloqueia**.
- Uma conta tem **um** papel. Quem é dono de loja e também entrega precisa de
  duas contas (como no original).

---

## 1. Painel do Cliente

**Rota:** `/` (home) · **Papel:** `CLIENT` (navegação pública; checkout exige login)

### O que o cliente vê

- **Home:** busca por restaurante ou prato, categorias, banners promocionais e
  lista de restaurantes aprovados e abertos, com logo, taxa de entrega e valor
  mínimo.
- **Página da loja:** banner, logo, descrição, chave Pix, taxa, valor mínimo e
  cardápio com produtos, adicionais e pausa de produto.
- **Sacola:** itens de **uma loja por vez** (adicionar item de outra loja limpa
  a sacola, com aviso), cupom, subtotal, desconto, taxa e total.
- **Meus pedidos:** histórico com status, itens, total e avaliação.
- **Favoritos:** lojas favoritadas.

### Fluxo — fazer um pedido

```
1. Buscar/filtrar restaurante → abrir a loja
2. Adicionar produtos (+ adicionais) à sacola
3. Sacola → aplicar cupom (ex.: BEMVINDO10 = −10%)
4. Escolher entrega ou retirada
   · Entrega: endereço obrigatório + taxa de entrega
   · Retirada: sem taxa, sem endereço
5. Escolher pagamento: Pix (Mercado Pago) · Dinheiro · Cartão na entrega
   · Pix: gera QR Code; o pedido fica AWAITING_CONFIRMATION até o webhook
     confirmar o pagamento (ou expira)
6. Confirmar → pedido criado (RECEIVED) → acompanhar em "Meus pedidos"
7. Pedido entregue → avaliar de 1 a 5 estrelas
```

### Permissões do cliente

| Pode | Não pode |
|---|---|
| Ver lojas, cardápios e banners | Ver pedidos de outros clientes |
| Criar/editar a própria sacola | Criar pedido abaixo do valor mínimo da loja |
| Criar pedido (só da loja da sacola) | Alterar status de pedido |
| Cancelar o próprio pedido **enquanto estiver `RECEIVED`** | Cancelar pedido já aceito/preparando |
| Avaliar pedido **entregue** (1 vez) | Avaliar pedido não entregue |
| Favoritar lojas | Criar cupom, banner ou produto |

---

## 2. Painel do Restaurante

**Rota:** `/loja` · **Papel:** `RESTAURANT` (um usuário = uma loja)

### O que a loja vê

- **Dashboard:** pedidos recebidos (com filtros por status), cardápio, logo e
  banner, dados da loja (nome, descrição, chave Pix, taxa, valor mínimo,
  aberto/fechado).
- **Pedidos:** cada pedido mostra número, cliente, itens (+ adicionais),
  tipo (entrega/retirada), endereço, pagamento, total e status, com os botões
  de avanço permitidos.
- **Cardápio:** criar/editar/pausar produtos, preço, descrição, foto e
  adicionais.
- **Logo e banner:** upload de foto própria ou imagem pronta; loja sem imagem
  usa iniciais + cor como fallback (igual ao original).
- **Financeiro da loja:** vendas entregues, repasses e taxas (somente da
  própria loja).

### Fluxo — atender um pedido

```
RECEIVED → (loja aceita) ACCEPTED → (começa o preparo) PREPARING
→ (pronto) READY_PICKUP
   · Retirada: o cliente busca; a loja marca DELIVERED na retirada
   · Entrega: o pedido entra na fila de ofertas do entregador (WAITING_DRIVER)
→ OUT_FOR_DELIVERY → DELIVERED
```

- A loja pode **recusar** um pedido `RECEIVED` (vira `CANCELLED`, com motivo).
- A loja **não** pode pular etapas nem voltar um pedido para trás.
- Pagamento em Pix: a loja acompanha o status do pagamento no pedido
  (`AWAITING_CONFIRMATION` → pago via webhook). Não há mais "confirmação
  manual" — ver [`mercado-pago.md`](mercado-pago.md).

### Permissões da loja

| Pode | Não pode |
|---|---|
| Ver e avançar **seus próprios** pedidos | Ver pedidos de outras lojas |
| Recusar pedido `RECEIVED` (com motivo) | Alterar pedido de outra loja |
| Gerenciar **seu** cardápio, logo, banner e dados | Criar cupom global ou banner da home |
| Ver **seu** financeiro | Ver financeiro de outras lojas ou da plataforma |
| Abrir/fechar a loja | Se aprovar (só o Superadmin aprova) |

---

## 3. Painel do Entregador

**Rota:** `/entregador` · **Papel:** `DRIVER`

### O que o entregador vê

- **Status online/offline:** só recebe ofertas quando está online.
- **Ofertas abertas:** pedidos `WAITING_DRIVER` (prontos para coleta), com
  loja, endereço de entrega, valor do pedido e valor do repasse.
- **Minhas entregas:** pedidos aceitos por ele, com os botões de avanço.
- **Ganhos:** total de repasses recebidos e histórico de entregas.
- **Dados:** veículo, placa, chave Pix para repasse, troca de senha.

### Fluxo — fazer uma entrega

```
1. Ficar online
2. Oferta aparece (pedido WAITING_DRIVER, pronto na loja)
3. Aceitar a oferta → pedido vira OUT_FOR_DELIVERY e fica vinculado a ele
4. Retirar na loja (confirmar coleta)
5. Entregar ao cliente → marcar DELIVERED
6. Repasse creditado nos ganhos (valor configurado por restaurante)
```

- Só **um** entregador aceita cada oferta (reserva atômica no servidor — o
  primeiro a aceitar leva; os demais veem "oferta indisponível").
- O entregador só vê ofertas quando online e aprovado.
- Offline, ele continua vendo "Minhas entregas" para concluir o que aceitou.

### Permissões do entregador

| Pode | Não pode |
|---|---|
| Ficar online/offline | Ver ofertas quando offline |
| Aceitar oferta `WAITING_DRIVER` | Aceitar oferta já aceita por outro entregador |
| Avançar **suas** entregas (coleta → entregue) | Alterar pedido que não é dele |
| Ver **seus** ganhos e histórico | Ver ganhos de outros entregadores |
| Trocar a própria senha e dados | Ver dados de lojas ou clientes além do necessário para a entrega |

---

## 4. Painel do Superadmin ("Gerenciar tudo")

**Rota:** `/admin` · **Papel:** `SUPERADMIN`

É o antigo painel Admin do standalone, com as mesmas abas e mais duas:

| Aba | O que faz |
|---|---|
| **Pedidos** | Ver todos os pedidos da plataforma, filtrar por status/loja/entregador e avançar/cancelar qualquer pedido (com registro de quem fez) |
| **Lojas** | Listar lojas, aprovar/bloquear, ver quais estão sem logo/banner, editar dados |
| **Entregadores** | Listar entregadores, aprovar/bloquear, ver veículo/placa, ganhos e repasses |
| **Cupons** | Criar/editar/desativar cupons (código, %, validade, uso máximo, valor mínimo, loja vinculada ou global) |
| **Financeiro** | Vendas entregues (total e por loja), repasses a entregadores, registrar repasse pago |
| **Banners** | Criar/editar/desativar banners da home |
| **Categorias** | Criar/editar categorias de restaurantes |
| **Configurações** | Taxa de entrega padrão, repasse padrão do entregador, troca de senha, logs de auditoria |
| **Usuários** *(novo)* | Listar/bloquear usuários de qualquer papel; criar outros Superadmins |

### Fluxo — aprovar um cadastro

```
1. Loja/entregador se cadastra → status "pendente"
2. Superadmin abre a aba Lojas/Entregadores → vê o pendente
3. Aprovar → o usuário consegue logar e operar
   Bloquear → o login passa a ser negado (vale também para conta já aprovada)
4. Toda aprovação/bloqueio fica no log de auditoria (quem, quando, qual conta)
```

### Permissões do Superadmin

| Pode | Não pode |
|---|---|
| Tudo acima, em todas as lojas e entregadores | Apagar pedidos ou logs de auditoria |
| Criar outros Superadmins | Se remover a si mesmo como último Superadmin |
| Ver financeiro da plataforma inteira | Ver senhas de ninguém (só hashes bcrypt) |
| Alterar configurações globais | Alterar o código-fonte pela interface (só via deploy) |

> **Segurança:** a senha do Superadmin é criada no seed por variável de
> ambiente (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) e **deve ser trocada no primeiro
> acesso**. Não existe mais "criar senha do Admin no primeiro acesso pelo
> navegador" — isso era um dos problemas do original (ver
> [`AUDITORIA.md`](AUDITORIA.md#31-críticos)).

---

## 5. Matriz de permissões (resumo)

| Ação | Cliente | Restaurante | Entregador | Superadmin |
|---|---|---|---|---|
| Ver lojas/cardápios | ✅ | ✅ | ✅ | ✅ |
| Criar pedido | ✅ | ❌ | ❌ | ❌ |
| Cancelar pedido `RECEIVED` | ✅ (o próprio) | ❌ | ❌ | ✅ |
| Aceitar/recusar pedido | ❌ | ✅ (o seu) | ❌ | ✅ |
| Avançar preparo | ❌ | ✅ (o seu) | ❌ | ✅ |
| Aceitar oferta de entrega | ❌ | ❌ | ✅ | ❌ |
| Confirmar entrega | ❌ | ✅ (retirada) | ✅ (a sua) | ✅ |
| Gerenciar cardápio | ❌ | ✅ (o seu) | ❌ | ✅ |
| Criar cupom/banner | ❌ | ❌ | ❌ | ✅ |
| Aprovar loja/entregador | ❌ | ❌ | ❌ | ✅ |
| Ver financeiro | ❌ | ✅ (o seu) | ✅ (o seu) | ✅ (tudo) |
| Ver logs de auditoria | ❌ | ❌ | ❌ | ✅ |

---

## 6. Estados do pedido (referência rápida)

| Estado | Quem vê | Descrição |
|---|---|---|
| `RECEIVED` | Cliente, loja, admin | Pedido criado, aguardando a loja |
| `AWAITING_CONFIRMATION` | Cliente, loja, admin | Pix gerado, aguardando pagamento |
| `ACCEPTED` | Cliente, loja, admin | Loja aceitou |
| `PREPARING` | Cliente, loja, admin | Em preparo |
| `READY_PICKUP` | Cliente, loja, admin | Pronto (retirada ou aguardando entregador) |
| `WAITING_DRIVER` | Loja, entregador, admin | Pronto, aguardando entregador aceitar |
| `OUT_FOR_DELIVERY` | Cliente, loja, entregador, admin | Entregador a caminho |
| `DELIVERED` | Todos | Entregue |
| `CANCELLED` | Cliente, loja, admin | Cancelado/recusado (com motivo) |

O diagrama completo de transições permitidas está em [`api.md`](api.md#3-pedidos--apiorders).
