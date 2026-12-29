// Tipos compartilhados — espelham o contrato da API do backend (ver docs/).
export type Role = 'cliente' | 'loja' | 'entregador' | 'admin';
export type Plan = 'basico' | 'profissional' | 'premium';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  restaurantId?: string;
  vehicle?: string;
  plate?: string;
  pix?: string;
  phone?: string;
  approved?: boolean;
  online?: boolean;
}

export interface Addon {
  id?: string;
  name: string;
  price: number;
}

export interface Variation {
  id?: string;
  name: string;
  price: number;
}

export interface Product {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category?: string;
  addons: Addon[];
  variations?: Variation[];
  sizes?: Variation[];
  stock: number;
  active: boolean;
  promoPrice?: number;
}

export interface Restaurant {
  id: string;
  name: string;
  category: string;
  description: string;
  fee: number;
  minOrder: number;
  open: boolean;
  approved: boolean;
  pix: string;
  logo: string;
  banner: string;
  color: string;
  rating: number;
  reviews: number;
  etaMin: number;
  etaMax: number;
  plan?: Plan;
  commissionPct?: number;
  products: Product[];
}

export interface CartItem {
  productId: string;
  restaurantId: string;
  name: string;
  unitPrice: number;
  qty: number;
  addons: Addon[];
  size?: string;
  notes?: string;
  image?: string;
}

export type OrderStatus =
  | 'aguardando_loja'
  | 'aceito'
  | 'preparando'
  | 'pronto_coleta'
  | 'a_caminho'
  | 'entregue'
  | 'recusado'
  | 'cancelado'
  | 'avaliado';

export const ORDER_STATUSES: { key: OrderStatus; label: string }[] = [
  { key: 'aguardando_loja', label: 'Aguardando a loja' },
  { key: 'aceito', label: 'Pedido aceito' },
  { key: 'preparando', label: 'Preparando' },
  { key: 'pronto_coleta', label: 'Pronto para coleta' },
  { key: 'a_caminho', label: 'A caminho' },
  { key: 'entregue', label: 'Entregue' },
  { key: 'recusado', label: 'Recusado' },
  { key: 'cancelado', label: 'Cancelado' },
  { key: 'avaliado', label: 'Avaliado' },
];

export const ORDER_FLOW: OrderStatus[] = [
  'aguardando_loja',
  'aceito',
  'preparando',
  'pronto_coleta',
  'a_caminho',
  'entregue',
];

export function orderStatusLabel(s: OrderStatus): string {
  return ORDER_STATUSES.find((x) => x.key === s)?.label ?? s;
}

export interface OrderItem {
  name: string;
  qty: number;
  unitPrice: number;
  addons: string[];
  notes?: string;
}

export interface Order {
  id: string;
  num: string;
  restaurantId: string;
  restaurantName?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
  type: 'entrega' | 'retirada';
  address: string;
  pay: 'Pix' | 'Dinheiro' | 'Cartão';
  status: OrderStatus;
  client: string;
  driverId?: string | null;
  driverName?: string;
  rating?: number | null;
  createdAt: string;
}

export interface Coupon {
  code: string;
  pct: number;
  active: boolean;
  global?: boolean;
  restaurantId?: string;
}

export interface Banner {
  id: string;
  title: string;
  active: boolean;
}

export interface Driver {
  id: string;
  name: string;
  email: string;
  vehicle: string;
  plate: string;
  pix: string;
  online: boolean;
  approved: boolean;
  earnings: number;
  rating?: number;
  deliveries?: number;
}

export interface LogEntry {
  id: string;
  at: string;
  action: string;
}

export function money(v: number): string {
  return 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
