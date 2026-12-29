# Delivery Pro — Frontend (React 18 + TypeScript + Vite + Tailwind)

Frontend do Delivery Pro Profissional. Consome a API do backend (`VITE_API_URL`, padrão `http://localhost:3001/api`) com JWT em memória + refresh automático.

## Como rodar

```bash
cp .env.example .env   # ajuste VITE_API_URL se o backend estiver em outro endereço
npm install
npm run dev            # http://localhost:5173
npm run build          # tsc + vite (gera dist/)
npm run preview        # serve o build de produção
```

## Comportamento sem API (modo demonstração)

Se a API estiver fora do ar, o app mostra um banner amarelo **“MODO DEMONSTRAÇÃO”** e usa dados de exemplo locais (em memória, somem ao recarregar). Nada feito nesse modo é real. Contas demo em `/demo`:

| Papel | E-mail | Senha |
|---|---|---|
| Cliente | cliente@exemplo.com | 123456 |
| Loja | loja@exemplo.com | 123456 |
| Entregador | entregador@exemplo.com | 123456 |
| Admin | admin@deliverypro.com | admin123 |

O Admin também aceita a senha `admin123` na tela de entrada do painel.

## Rotas

`/` home • `/restaurante/:id` • `/sacola` • `/pedidos` • `/pedido/:id` (polling 5s) • `/login` • `/cadastro` • `/recuperar-senha` • `/perfil` • `/favoritos` • `/loja` • `/entregador` • `/admin` • `/institucional` • `/precos` • `/recursos` • `/contato` • `/demo` • `/privacidade` • `/termos`

## Estrutura

- `src/components/` — Header, Footer, RestaurantCard, ProductCard, CartDrawer, OrderTimeline, Charts (SVG/CSS), Modal, Toast
- `src/pages/` — uma página por rota
- `src/contexts/` — AuthContext, CartContext, ThemeContext (claro/escuro persistido), ToastContext
- `src/services/api.ts` — fetch com refresh de token; modo demo quando a API cai
- `src/data/demo.ts` — dados de exemplo (mesmos do projeto original standalone)
- `public/` — robots.txt, sitemap.xml, manifest.webmanifest, sw.js, ícones SVG

## Notas

- Não usa localStorage como banco: o token JWT vive só em memória; só a preferência de tema é persistida no navegador.
- Pix sem gateway real: o cliente paga na chave Pix da loja e a loja confirma manualmente (mesmo comportamento do original).
- O Admin exporta relatórios reais em CSV, XLSX e PDF.
