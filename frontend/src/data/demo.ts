// Dados de exemplo para o MODO DEMONSTRAÇÃO (quando a API está fora do ar).
// São os mesmos dados do projeto original (delivery-pro standalone) — NÃO são dados reais.
// O banner "Modo demonstração" é exibido em toda a tela enquanto este modo estiver ativo.
import type { Banner, Coupon, Driver, LogEntry, Order, Restaurant, User } from '../types';

export const DEMO_CATEGORIES = ['Lanches', 'Pizzas', 'Marmitas', 'Açaí', 'Doces', 'Bebidas', 'Japonesa', 'Saudável'];

export const DEMO_BANNERS: Banner[] = [
  { id: 'b1', title: '🔥 Semana do Smash — 10% OFF com BEMVINDO10', active: true },
  { id: 'b2', title: '🚀 Entrega grátis na primeira compra com o cupom BEMVINDO10', active: true },
];

export const DEMO_COUPONS: Coupon[] = [
  { code: 'BEMVINDO10', pct: 10, active: true, global: true },
  { code: 'PIZZA15', pct: 15, active: true, restaurantId: 'r2' },
];

export const DEMO_RESTAURANTS: Restaurant[] = [
  {
    id: 'r1',
    name: 'Casa do Smash',
    category: 'Lanches',
    description: 'Smash artesanal, pão brioche e batata crocante.',
    fee: 5,
    minOrder: 20,
    open: true,
    approved: true,
    pix: 'smash@pix.com',
    logo: '',
    banner: '',
    color: '#EA1D2C',
    rating: 4.8,
    reviews: 312,
    etaMin: 25,
    etaMax: 40,
    plan: 'profissional',
    commissionPct: 10,
    products: [
      {
        id: 'p1', restaurantId: 'r1', name: 'Smash Duplo da Casa', price: 33.9,
        description: 'Dois smash, queijo cheddar, alface, tomate e molho da casa.',
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
        addons: [{ name: 'Bacon', price: 5 }, { name: 'Queijo extra', price: 4 }, { name: 'Ovo', price: 3 }],
        sizes: [{ name: 'Simples', price: 0 }, { name: 'Duplo', price: 8 }, { name: 'Triplo', price: 14 }],
        stock: 20, active: true,
      },
      {
        id: 'p2', restaurantId: 'r1', name: 'Batata Frita da Casa', price: 14.9,
        description: 'Batata crocante com páprica e sal grosso.',
        image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400',
        addons: [{ name: 'Cheddar e bacon', price: 6 }],
        stock: 30, active: true,
      },
      {
        id: 'p3', restaurantId: 'r1', name: 'Refrigerante Lata', price: 6,
        description: 'Coca, Guaraná ou laranja — gelado.',
        image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400',
        addons: [], stock: 50, active: true,
      },
    ],
  },
  {
    id: 'r2',
    name: 'Pizzaria do Bairro',
    category: 'Pizzas',
    description: 'Pizza de massa leve, forno a lenha.',
    fee: 6,
    minOrder: 25,
    open: true,
    approved: true,
    pix: 'pizza@pix.com',
    logo: '',
    banner: '',
    color: '#EA1D2C',
    rating: 4.7,
    reviews: 198,
    etaMin: 30,
    etaMax: 50,
    plan: 'basico',
    commissionPct: 8,
    products: [
      {
        id: 'p4', restaurantId: 'r2', name: 'Pizza Margherita', price: 39.9,
        description: 'Molho de tomate, mussarela e manjericão fresco.',
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400',
        addons: [{ name: 'Borda recheada', price: 8 }],
        sizes: [{ name: 'Média (6 fatias)', price: 0 }, { name: 'Grande (8 fatias)', price: 12 }, { name: 'Família (12 fatias)', price: 22 }],
        stock: 15, active: true,
      },
      {
        id: 'p5', restaurantId: 'r2', name: 'Pizza Calabresa', price: 42.9,
        description: 'Calabresa, cebola, azeitona e orégano.',
        image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400',
        addons: [{ name: 'Catupiry', price: 5 }, { name: 'Borda recheada', price: 8 }],
        sizes: [{ name: 'Média (6 fatias)', price: 0 }, { name: 'Grande (8 fatias)', price: 12 }, { name: 'Família (12 fatias)', price: 22 }],
        stock: 15, active: true,
      },
    ],
  },
  {
    id: 'r3',
    name: 'Marmitaria da Dona Lú',
    category: 'Marmitas',
    description: 'Comida caseira de verdade, feita na hora.',
    fee: 4,
    minOrder: 15,
    open: true,
    approved: true,
    pix: 'marmita@pix.com',
    logo: '',
    banner: '',
    color: '#FF6A00',
    rating: 4.9,
    reviews: 521,
    etaMin: 20,
    etaMax: 35,
    plan: 'premium',
    commissionPct: 12,
    products: [
      {
        id: 'p6', restaurantId: 'r3', name: 'Marmita Executiva', price: 19.9,
        description: 'Arroz, feijão, bife acebolado, batata frita e salada.',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
        addons: [{ name: 'Ovo frito', price: 3 }, { name: 'Porção extra de arroz', price: 4 }],
        sizes: [{ name: 'Pequena', price: 0 }, { name: 'Média', price: 4 }, { name: 'Grande', price: 8 }],
        stock: 25, active: true,
      },
    ],
  },
];

export const DEMO_USERS: (User & { password: string })[] = [
  { id: 'u1', name: 'Cliente Exemplo', email: 'cliente@exemplo.com', password: '123456', role: 'cliente' },
  { id: 'u2', name: 'Dono da Casa do Smash', email: 'loja@exemplo.com', password: '123456', role: 'loja', restaurantId: 'r1' },
  { id: 'u3', name: 'Carlos Entregador', email: 'entregador@exemplo.com', password: '123456', role: 'entregador', vehicle: 'Moto', plate: 'ABC1D23', pix: 'carlos@pix.com', online: false, approved: true },
  { id: 'u4', name: 'Admin Delivery Pro', email: 'admin@deliverypro.com', password: 'admin123', role: 'admin' },
];

export const DEMO_DRIVERS: Driver[] = [
  { id: 'u3', name: 'Carlos Entregador', email: 'entregador@exemplo.com', vehicle: 'Moto', plate: 'ABC1D23', pix: 'carlos@pix.com', online: false, approved: true, earnings: 125.5, rating: 4.9, deliveries: 38 },
  { id: 'd2', name: 'Ana Souza', email: 'ana@exemplo.com', vehicle: 'Bike', plate: '', pix: 'ana@pix.com', online: true, approved: true, earnings: 89, rating: 4.8, deliveries: 21 },
];

export const DEMO_ORDERS: Order[] = [
  {
    id: 'o1', num: 'DP-482913', restaurantId: 'r1', restaurantName: 'Casa do Smash',
    items: [{ name: 'Smash Duplo da Casa', qty: 2, unitPrice: 33.9, addons: ['Bacon'] }],
    subtotal: 77.8, discount: 7.78, fee: 5, total: 75.02, type: 'entrega',
    address: 'Rua das Flores, 123 — Centro', pay: 'Pix', status: 'preparando',
    client: 'Cliente Exemplo', driverId: null, rating: null, createdAt: new Date().toLocaleString('pt-BR'),
  },
  {
    id: 'o2', num: 'DP-482900', restaurantId: 'r2', restaurantName: 'Pizzaria do Bairro',
    items: [{ name: 'Pizza Calabresa', qty: 1, unitPrice: 42.9, addons: ['Catupiry'] }],
    subtotal: 47.9, discount: 0, fee: 6, total: 53.9, type: 'entrega',
    address: 'Av. Central, 456 — Bairro Novo', pay: 'Dinheiro', status: 'entregue',
    client: 'Cliente Exemplo', driverId: 'u3', driverName: 'Carlos Entregador', rating: 5, createdAt: new Date().toLocaleString('pt-BR'),
  },
];

export const DEMO_LOGS: LogEntry[] = [
  { id: 'l1', at: new Date().toLocaleString('pt-BR'), action: 'Sistema iniciado com dados de exemplo (modo demonstração)' },
  { id: 'l2', at: new Date().toLocaleString('pt-BR'), action: 'Pedido DP-482913 criado (R$ 75,02, Pix)' },
];
