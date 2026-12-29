// Camada de API: fetch com JWT em memória + refresh automático.
// A API nunca é chamada com localStorage como banco: o token vive só em memória
// (variáveis de módulo). Se a API estiver fora do ar, o erro é propagado e a UI
// entra no modo demonstração (dados locais, claramente marcados).
import type { Banner, Coupon, Driver, LogEntry, Order, OrderStatus, Product, Restaurant, User } from '../types';
import { DEMO_BANNERS, DEMO_COUPONS, DEMO_DRIVERS, DEMO_LOGS, DEMO_ORDERS, DEMO_RESTAURANTS, DEMO_USERS } from '../data/demo';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:3001/api';

// --- estado em memória (nunca persistido) ---
let accessToken: string | null = null;
let refreshToken: string | null = null;
let demoMode = false;
const demoListeners = new Set<(on: boolean) => void>();

export function isDemoMode(): boolean {
  return demoMode;
}
export function onDemoModeChange(fn: (on: boolean) => void): () => void {
  demoListeners.add(fn);
  return () => demoListeners.delete(fn);
}
function setDemoMode(on: boolean) {
  if (demoMode === on) return;
  demoMode = on;
  demoListeners.forEach((fn) => fn(on));
}

export function setTokens(access: string | null, refresh: string | null) {
  accessToken = access;
  refreshToken = refresh;
}
export function getAccessToken(): string | null {
  return accessToken;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    // API fora do ar / sem rede -> modo demonstração
    setDemoMode(true);
    throw new ApiError(0, 'Não foi possível conectar à API. Verifique sua conexão ou tente mais tarde.');
  }
  if (res.status === 401 && retry && refreshToken) {
    const ok = await refresh();
    if (ok) return request<T>(path, init, false);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, (body as { message?: string }).message || `Erro ${res.status}`);
  }
  setDemoMode(false);
  return res.json() as Promise<T>;
}

async function refresh(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { accessToken: string; refreshToken?: string };
    accessToken = data.accessToken;
    if (data.refreshToken) refreshToken = data.refreshToken;
    return true;
  } catch {
    return false;
  }
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { method: 'GET' });
    const ok = res.ok;
    setDemoMode(!ok);
    return ok;
  } catch {
    setDemoMode(true);
    return false;
  }
}

// --- estado local do modo demo (em memória; some ao recarregar) ---
let demoOrders: Order[] = [...DEMO_ORDERS];
let demoRestaurants: Restaurant[] = JSON.parse(JSON.stringify(DEMO_RESTAURANTS)) as Restaurant[];
let demoCoupons: Coupon[] = [...DEMO_COUPONS];
let demoBanners: Banner[] = [...DEMO_BANNERS];
let demoDrivers: Driver[] = [...DEMO_DRIVERS];
let demoLogs: LogEntry[] = [...DEMO_LOGS];

const uid = () => 'id' + Date.now().toString(36) + Math.floor(Math.random() * 999);

export const api = {
  // ---- auth ----
  async login(email: string, password: string): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    if (demoMode) {
      const u = DEMO_USERS.find((x) => x.email === email.toLowerCase() && x.password === password);
      if (!u) throw new ApiError(401, 'E-mail ou senha inválidos (modo demonstração).');
      const { password: _p, ...user } = u;
      return { user, accessToken: 'demo-token', refreshToken: 'demo-refresh' };
    }
    const data = await request<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },
  async register(payload: { name: string; email: string; password: string; role: string; phone?: string }): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    if (demoMode) {
      const user: User = { id: uid(), name: payload.name, email: payload.email, role: payload.role as User['role'], approved: payload.role === 'cliente' };
      return { user, accessToken: 'demo-token', refreshToken: 'demo-refresh' };
    }
    const data = await request<{ user: User; accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setTokens(data.accessToken, data.refreshToken);
    return data;
  },
  async requestPasswordReset(email: string): Promise<void> {
    if (demoMode) return; // no modo demo, apenas simula o envio
    await request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
  },
  logout() {
    setTokens(null, null);
  },

  // ---- catálogo público ----
  async getRestaurants(): Promise<Restaurant[]> {
    if (demoMode) return demoRestaurants;
    return request<Restaurant[]>('/restaurants');
  },
  async getRestaurant(id: string): Promise<Restaurant> {
    if (demoMode) {
      const r = demoRestaurants.find((x) => x.id === id);
      if (!r) throw new ApiError(404, 'Restaurante não encontrado.');
      return r;
    }
    return request<Restaurant>(`/restaurants/${id}`);
  },
  async getCategories(): Promise<string[]> {
    if (demoMode) return ['Lanches', 'Pizzas', 'Marmitas', 'Açaí', 'Doces', 'Bebidas', 'Japonesa', 'Saudável'];
    return request<string[]>('/categories');
  },
  async getBanners(): Promise<Banner[]> {
    if (demoMode) return demoBanners;
    return request<Banner[]>('/banners');
  },
  async validateCoupon(code: string): Promise<Coupon | null> {
    if (demoMode) return demoCoupons.find((c) => c.code === code.toUpperCase() && c.active) ?? null;
    return request<Coupon | null>(`/coupons/validate?code=${encodeURIComponent(code)}`);
  },

  // ---- pedidos (cliente) ----
  async createOrder(payload: {
    restaurantId: string; items: { productId: string; qty: number; addons: string[]; size?: string; notes?: string }[];
    couponCode?: string; type: 'entrega' | 'retirada'; address: string; pay: string;
  }): Promise<Order> {
    if (demoMode) {
      const r = demoRestaurants.find((x) => x.id === payload.restaurantId);
      const subtotal = payload.items.reduce((s, it) => {
        const p = r?.products.find((x) => x.id === it.productId);
        return s + (p ? p.price * it.qty : 0);
      }, 0);
      const coupon = payload.couponCode ? demoCoupons.find((c) => c.code === payload.couponCode!.toUpperCase() && c.active) : undefined;
      const discount = coupon ? (subtotal * coupon.pct) / 100 : 0;
      const fee = payload.type === 'entrega' ? r?.fee ?? 5 : 0;
      const order: Order = {
        id: uid(), num: 'DP-' + Math.floor(100000 + Math.random() * 899999),
        restaurantId: payload.restaurantId, restaurantName: r?.name,
        items: payload.items.map((it) => {
          const p = r?.products.find((x) => x.id === it.productId);
          return { name: p?.name ?? 'Produto', qty: it.qty, unitPrice: p?.price ?? 0, addons: it.addons, notes: it.notes };
        }),
        subtotal, discount, fee, total: subtotal - discount + fee, type: payload.type,
        address: payload.address, pay: payload.pay as Order['pay'], status: 'aguardando_loja',
        client: 'Cliente (demo)', driverId: null, rating: null, createdAt: new Date().toLocaleString('pt-BR'),
      };
      demoOrders.unshift(order);
      demoLogs.unshift({ id: uid(), at: new Date().toLocaleString('pt-BR'), action: `Pedido ${order.num} criado (${order.pay}) — modo demonstração` });
      return order;
    }
    return request<Order>('/orders', { method: 'POST', body: JSON.stringify(payload) });
  },
  async getMyOrders(): Promise<Order[]> {
    if (demoMode) return demoOrders;
    return request<Order[]>('/orders/mine');
  },
  async getOrder(id: string): Promise<Order> {
    if (demoMode) {
      const o = demoOrders.find((x) => x.id === id);
      if (!o) throw new ApiError(404, 'Pedido não encontrado.');
      return o;
    }
    return request<Order>(`/orders/${id}`);
  },
  async rateOrder(id: string, rating: number): Promise<void> {
    if (demoMode) {
      const o = demoOrders.find((x) => x.id === id);
      if (o) { o.rating = rating; o.status = 'avaliado'; }
      return;
    }
    await request(`/orders/${id}/rate`, { method: 'POST', body: JSON.stringify({ rating }) });
  },
  async setOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    if (demoMode) {
      const o = demoOrders.find((x) => x.id === id);
      if (!o) throw new ApiError(404, 'Pedido não encontrado.');
      o.status = status;
      return o;
    }
    return request<Order>(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  },

  // ---- loja ----
  async getStoreOrders(restaurantId: string): Promise<Order[]> {
    if (demoMode) return demoOrders.filter((o) => o.restaurantId === restaurantId);
    return request<Order[]>(`/stores/${restaurantId}/orders`);
  },
  async updateProduct(restaurantId: string, product: Product): Promise<Product> {
    if (demoMode) {
      const r = demoRestaurants.find((x) => x.id === restaurantId);
      if (!r) throw new ApiError(404, 'Loja não encontrada.');
      const idx = r.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) r.products[idx] = product; else r.products.push(product);
      return product;
    }
    return request<Product>(`/stores/${restaurantId}/products/${product.id}`, { method: 'PUT', body: JSON.stringify(product) });
  },
  async createProduct(restaurantId: string, product: Omit<Product, 'id'>): Promise<Product> {
    if (demoMode) {
      const p: Product = { ...product, id: uid() };
      const r = demoRestaurants.find((x) => x.id === restaurantId);
      r?.products.push(p);
      return p;
    }
    return request<Product>(`/stores/${restaurantId}/products`, { method: 'POST', body: JSON.stringify(product) });
  },
  async updateRestaurant(id: string, patch: Partial<Restaurant>): Promise<Restaurant> {
    if (demoMode) {
      const r = demoRestaurants.find((x) => x.id === id);
      if (!r) throw new ApiError(404, 'Loja não encontrada.');
      Object.assign(r, patch);
      return r;
    }
    return request<Restaurant>(`/restaurants/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  },

  // ---- entregador ----
  async getOffers(): Promise<Order[]> {
    if (demoMode) return demoOrders.filter((o) => o.status === 'pronto_coleta' && !o.driverId);
    return request<Order[]>('/driver/offers');
  },
  async getDriverOrders(): Promise<Order[]> {
    if (demoMode) return demoOrders.filter((o) => o.driverId === 'u3');
    return request<Order[]>('/driver/orders');
  },
  async acceptOffer(orderId: string): Promise<Order> {
    if (demoMode) {
      const o = demoOrders.find((x) => x.id === orderId);
      if (!o) throw new ApiError(404, 'Pedido não encontrado.');
      o.driverId = 'u3'; o.driverName = 'Carlos Entregador'; o.status = 'a_caminho';
      return o;
    }
    return request<Order>(`/driver/orders/${orderId}/accept`, { method: 'POST' });
  },
  async setDriverOnline(online: boolean): Promise<void> {
    if (demoMode) {
      const d = demoDrivers.find((x) => x.id === 'u3');
      if (d) d.online = online;
      return;
    }
    await request('/driver/online', { method: 'POST', body: JSON.stringify({ online }) });
  },

  // ---- admin ----
  async getAdminStats(): Promise<{ stores: number; customers: number; drivers: number; orders: number; pending: number; revenue: number; commissions: number }> {
    if (demoMode) {
      const revenue = demoOrders.filter((o) => o.status === 'entregue' || o.status === 'avaliado').reduce((s, o) => s + o.total, 0);
      return { stores: demoRestaurants.length, customers: 4, drivers: demoDrivers.length, orders: demoOrders.length, pending: demoOrders.filter((o) => o.status === 'aguardando_loja').length, revenue, commissions: revenue * 0.1 };
    }
    return request('/admin/stats');
  },
  async getAllRestaurants(): Promise<Restaurant[]> {
    return this.getRestaurants();
  },
  async approveRestaurant(id: string, approved: boolean): Promise<void> {
    if (demoMode) {
      const r = demoRestaurants.find((x) => x.id === id);
      if (r) r.approved = approved;
      return;
    }
    await request(`/admin/restaurants/${id}/approve`, { method: 'POST', body: JSON.stringify({ approved }) });
  },
  async getAllDrivers(): Promise<Driver[]> {
    if (demoMode) return demoDrivers;
    return request<Driver[]>('/admin/drivers');
  },
  async approveDriver(id: string, approved: boolean): Promise<void> {
    if (demoMode) {
      const d = demoDrivers.find((x) => x.id === id);
      if (d) d.approved = approved;
      return;
    }
    await request(`/admin/drivers/${id}/approve`, { method: 'POST', body: JSON.stringify({ approved }) });
  },
  async getCoupons(): Promise<Coupon[]> {
    if (demoMode) return demoCoupons;
    return request<Coupon[]>('/admin/coupons');
  },
  async createCoupon(c: Coupon): Promise<void> {
    if (demoMode) { demoCoupons.push(c); return; }
    await request('/admin/coupons', { method: 'POST', body: JSON.stringify(c) });
  },
  async getLogs(): Promise<LogEntry[]> {
    if (demoMode) return demoLogs;
    return request<LogEntry[]>('/admin/logs');
  },
  async updateBanners(banners: Banner[]): Promise<void> {
    if (demoMode) { demoBanners = banners; return; }
    await request('/admin/banners', { method: 'PUT', body: JSON.stringify({ banners }) });
  },
};
