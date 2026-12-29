// Compatibilidade frontend <-> API canônica.
// O frontend (React) fala o formato do app original (valores em reais, status
// em português, rotas /stores, /orders/mine, /auth/forgot-password...).
// A API canônica usa centavos, enum em inglês e rotas /restaurants.
// Esta camada traduz os dois lados; a API canônica continua sendo a fonte
// de verdade. Não é simulação: tudo aqui bate no Prisma/Postgres.
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { forbidden, notFound } from '../middleware/errorHandler';
import { requireSuperAdmin } from '../middleware/rbac';
import { loginUser, registerUser, requestPasswordReset } from '../services/auth';
import { changeOrderStatus, createOrder } from '../services/orders';
import { canTransition, type OrderStatus } from '../utils/orderStateMachine';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();

// ---- auth no formato do frontend (papéis em português, tokens no cadastro) ----
const ROLE_TO_BACK: Record<string, string> = { cliente: 'CUSTOMER', loja: 'RESTAURANT_OWNER', entregador: 'DRIVER' };
const ROLE_TO_FRONT: Record<string, string> = { CUSTOMER: 'cliente', RESTAURANT_OWNER: 'loja', DRIVER: 'entregador', SUPERADMIN: 'admin', STAFF: 'loja' };
function mapUser(u: any) {
  return { id: u.id, name: u.name, email: u.email, role: ROLE_TO_FRONT[u.role] ?? 'cliente', approved: u.active !== false };
}
router.post('/auth/register', asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const role = ROLE_TO_BACK[String(body.role ?? 'cliente').toLowerCase()] ?? 'CUSTOMER';
  await registerUser({ name: body.name, email: body.email, password: body.password, role, phone: body.phone });
  const result = await loginUser(body.email, body.password);
  const user: any = await prisma.user.findUnique({ where: { id: result.user.id }, include: { restaurants: { select: { id: true } }, driverProfile: { select: { online: true } } } });
  res.status(201).json({ user: { ...mapUser(result.user), restaurantId: user?.restaurants?.[0]?.id, online: user?.driverProfile?.online ?? false }, accessToken: result.accessToken, refreshToken: result.refreshToken });
}));
router.post('/auth/login', asyncHandler(async (req, res) => {
  const result = await loginUser(req.body.email, req.body.password);
  const user: any = await prisma.user.findUnique({ where: { id: result.user.id }, include: { restaurants: { select: { id: true } }, driverProfile: { select: { online: true } } } });
  res.json({ user: { ...mapUser(result.user), restaurantId: user?.restaurants?.[0]?.id, online: user?.driverProfile?.online ?? false }, accessToken: result.accessToken, refreshToken: result.refreshToken });
}));

const cents = (v: number) => Math.round(v * 100);
const reais = (c: number) => c / 100;

const STATUS_TO_FRONT: Record<string, string> = {
  RECEIVED: 'aguardando_loja', AWAITING_CONFIRMATION: 'aguardando_loja',
  ACCEPTED: 'aceito', PREPARING: 'preparando', READY_PICKUP: 'pronto_coleta',
  WAITING_DRIVER: 'pronto_coleta', OUT_FOR_DELIVERY: 'a_caminho',
  DELIVERED: 'entregue', CANCELLED: 'cancelado',
};
const STATUS_FROM_FRONT: Record<string, OrderStatus> = {
  aguardando_loja: 'AWAITING_CONFIRMATION', aceito: 'ACCEPTED',
  preparando: 'PREPARING', pronto_coleta: 'READY_PICKUP',
  a_caminho: 'OUT_FOR_DELIVERY', entregue: 'DELIVERED',
  recusado: 'CANCELLED', cancelado: 'CANCELLED',
};
const PLAN_TO_FRONT: Record<string, string> = { BASIC: 'basico', PRO: 'profissional', PREMIUM: 'premium' };

function mapProduct(p: any) {
  return {
    id: p.id, restaurantId: p.restaurantId, name: p.name,
    description: p.description ?? '', price: reais(p.priceCents),
    image: p.photoUrl ?? '', category: p.category?.name,
    addons: (p.addons ?? []).map((a: any) => ({ id: a.id, name: a.name, price: reais(a.priceCents) })),
    variations: (p.variants ?? []).map((v: any) => ({ id: v.id, name: v.name, price: reais(v.priceCents) })),
    sizes: (p.variants ?? []).map((v: any) => ({ id: v.id, name: v.name, price: reais(v.priceCents) })),
    stock: p.stock, active: p.active,
  };
}
function mapRestaurant(r: any, products: any[] = []) {
  return {
    id: r.id, name: r.name, category: r.categories?.[0]?.name ?? 'Lanches',
    description: r.description ?? '', fee: reais(r.deliveryFeeCents ?? 500),
    minOrder: reais(r.minOrderCents ?? 2000), open: r.status === 'APPROVED',
    approved: r.status === 'APPROVED', pix: r.pixKey ?? '',
    logo: r.logoUrl ?? '', banner: r.coverUrl ?? '', color: '#EA1D2C',
    rating: 0, reviews: 0, etaMin: 25, etaMax: 45,
    plan: PLAN_TO_FRONT[r.plan] ?? 'basico',
    commissionPct: Number(r.commissionPct ?? 0),
    products: products.map(mapProduct),
  };
}
function mapOrder(o: any) {
  const payMap: Record<string, string> = { PIX: 'Pix', CARD: 'Cartão', CASH: 'Dinheiro' };
  return {
    id: o.id, num: o.number, restaurantId: o.restaurantId,
    restaurantName: o.restaurant?.name,
    items: (o.items ?? []).map((i: any) => ({
      name: i.name, qty: i.quantity, unitPrice: reais(i.unitPriceCents),
      addons: (i.addons ?? []).map((a: any) => a.name ?? a), notes: i.notes ?? undefined,
    })),
    subtotal: reais(o.subtotalCents), discount: reais(o.discountCents),
    fee: reais(o.feeCents), total: reais(o.totalCents),
    type: o.type === 'PICKUP' ? 'retirada' : 'entrega',
    address: typeof o.address === 'string' ? o.address : (o.address?.street ?? ''),
    pay: payMap[o.paymentMethod] ?? 'Pix',
    status: STATUS_TO_FRONT[o.status] ?? 'aguardando_loja',
    client: o.customer?.name ?? 'Cliente',
    driverId: o.driverId ?? null,
    rating: null,
    createdAt: o.createdAt ? new Date(o.createdAt).toLocaleString('pt-BR') : '',
  };
}

// ---- auth: alias do frontend ----
router.post('/auth/forgot-password', asyncHandler(async (req, res) => {
  const { email } = validate(z.object({ email: z.string().email() }), req.body);
  const result = await requestPasswordReset(email);
  res.json({ message: 'Se o e-mail existir, você receberá instruções de recuperação.', ...(result as any) });
}));

// ---- catálogo público ----
router.get('/categories', asyncHandler(async (_req, res) => {
  const cats = await prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' }, select: { name: true } });
  res.json(cats.map((c) => c.name));
}));
router.get('/banners', asyncHandler(async (_req, res) => {
  const banners = await prisma.banner.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } });
  res.json(banners.map((b) => ({ id: b.id, title: b.title, active: b.active })));
}));
router.get('/coupons/validate', asyncHandler(async (req, res) => {
  const code = String(req.query.code ?? '').toUpperCase();
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active) throw notFound('Cupom inválido ou inativo');
  res.json({ code: coupon.code, pct: coupon.pct ?? 0, active: coupon.active, restaurantId: coupon.restaurantId ?? undefined });
}));

// ---- restaurantes no formato do frontend ----
router.get('/restaurants-full', authenticate, asyncHandler(async (_req, res) => {
  const list = await prisma.restaurant.findMany({
    include: { products: { include: { addons: true, variants: true } }, categories: true },
    orderBy: { name: 'asc' },
  });
  res.json(list.map((r) => mapRestaurant(r, r.products)));
}));

// ---- pedidos no formato do frontend ----
router.get('/orders/mine', authenticate, asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { customerId: req.user!.id },
    include: { items: true, restaurant: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders.map(mapOrder));
}));

router.post('/orders', authenticate, asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  // Formato do frontend: items [{productId, qty, addons:[nomes], size, notes}], type 'entrega'|'retirada', pay 'Pix'|'Dinheiro'|'Cartão', address string
  if (Array.isArray(body.items) && body.items.length && body.items[0].qty !== undefined) {
    const type = body.type === 'retirada' ? 'PICKUP' : 'DELIVERY';
    const payMap: Record<string, 'PIX' | 'CARD' | 'CASH'> = { Pix: 'PIX', 'Cartão': 'CARD', Dinheiro: 'CASH' };
    const items = [];
    for (const it of body.items) {
      const product = await prisma.product.findUnique({ where: { id: it.productId }, include: { addons: true, variants: true } });
      if (!product) throw notFound(`Produto ${it.productId} não encontrado`);
      const addons = (it.addons ?? []).map((name: string) => {
        const a = product.addons.find((x) => x.name === name);
        return a ? { addonId: a.id } : null;
      }).filter(Boolean);
      const variant = it.size ? product.variants.find((v) => v.name === it.size) : undefined;
      items.push({ productId: it.productId, quantity: it.qty, addons, variantId: variant?.id, notes: it.notes });
    }
    const order = await createOrder(req.user!.id, {
      restaurantId: body.restaurantId, items, type,
      paymentMethod: payMap[body.pay] ?? 'PIX',
      couponCode: body.couponCode,
      address: { street: body.address ?? '' },
      notes: undefined,
    });
    const full = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true, restaurant: { select: { name: true } } } });
    res.status(201).json(mapOrder(full));
    return;
  }
  // Formato canônico da API: items [{productId, quantity, addons:[{addonId}], variantId}], type DELIVERY/PICKUP, paymentMethod PIX/CARD/CASH
  const order = await createOrder(req.user!.id, {
    restaurantId: body.restaurantId,
    items: body.items,
    type: body.type ?? 'DELIVERY',
    paymentMethod: body.paymentMethod ?? 'PIX',
    couponCode: body.couponCode,
    address: body.address,
    notes: body.notes,
  });
  const full = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true, restaurant: { select: { name: true } } } });
  res.status(201).json(mapOrder(full));
}));

router.post('/orders/:id/rate', authenticate, asyncHandler(async (req, res) => {
  const { rating } = validate(z.object({ rating: z.number().int().min(1).max(5) }), req.body);
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw notFound('Pedido não encontrado');
  if (order.customerId !== req.user!.id) throw forbidden('Você não pode avaliar este pedido');
  const existing = await prisma.review.findFirst({ where: { orderId: req.params.id, userId: req.user!.id } });
  if (existing) await prisma.review.update({ where: { id: existing.id }, data: { rating } });
  else await prisma.review.create({ data: { orderId: req.params.id, userId: req.user!.id, restaurantId: order.restaurantId, rating } });
  res.json({ ok: true, rating });
}));

router.patch('/orders/:id/status', authenticate, asyncHandler(async (req, res) => {
  const raw = String(req.body?.status ?? '');
  const target = STATUS_FROM_FRONT[raw] ?? (raw as OrderStatus);
  if (!target) throw notFound('Status inválido');
  let current = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!current) throw notFound('Pedido não encontrado');
  // Avança passo a passo pelos estados intermediários exigidos pela máquina de estados
  const flow: OrderStatus[] = ['RECEIVED', 'AWAITING_CONFIRMATION', 'ACCEPTED', 'PREPARING', 'READY_PICKUP', 'WAITING_DRIVER', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  if (target === 'CANCELLED') {
    const updated = await changeOrderStatus(req.params.id, 'CANCELLED', req.user!);
    const full = await prisma.order.findUnique({ where: { id: req.params.id }, include: { items: true, restaurant: { select: { name: true } } } });
    res.json(mapOrder(full));
    return;
  }
  let idx = flow.indexOf(current.status as OrderStatus);
  const targetIdx = flow.indexOf(target);
  if (idx < 0 || targetIdx < 0 || targetIdx < idx) throw notFound('Transição de status inválida');
  let updated: any = current;
  while (idx < targetIdx) {
    const next = flow[idx + 1];
    if (!canTransition(updated.status as OrderStatus, next)) break;
    updated = await changeOrderStatus(req.params.id, next, req.user!);
    idx++;
  }
  const full = await prisma.order.findUnique({ where: { id: req.params.id }, include: { items: true, restaurant: { select: { name: true } } } });
  res.json(mapOrder(full));
}));

// ---- restaurantes no formato do frontend (array, valores em reais, com produtos) ----
router.get('/restaurants', asyncHandler(async (_req, res) => {
  const list = await prisma.restaurant.findMany({
    where: { status: 'APPROVED' },
    include: { products: { where: { active: true }, include: { addons: true, variants: true } }, categories: true },
    orderBy: { name: 'asc' },
  });
  res.json(list.map((r) => mapRestaurant(r, r.products)));
}));
router.get('/restaurants/:id', asyncHandler(async (req, res) => {
  const r = await prisma.restaurant.findUnique({ where: { id: req.params.id }, include: { products: { include: { addons: true, variants: true } }, categories: true } });
  if (!r) throw notFound('Restaurante não encontrado');
  res.json(mapRestaurant(r, r.products));
}));
router.patch('/restaurants/:id', authenticate, asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const data: any = {};
  if (body.name) data.name = body.name;
  if (body.description !== undefined) data.description = body.description;
  if (body.logo !== undefined) data.logoUrl = body.logo;
  if (body.banner !== undefined) data.coverUrl = body.banner;
  if (body.pix !== undefined) data.pixKey = body.pix;
  if (body.fee !== undefined) data.deliveryFeeCents = cents(Number(body.fee));
  if (body.minOrder !== undefined) data.minOrderCents = cents(Number(body.minOrder));
  if (body.commissionPct !== undefined) data.commissionPct = body.commissionPct;
  if (body.plan) data.plan = ({ basico: 'BASIC', profissional: 'PRO', premium: 'PREMIUM' } as any)[body.plan] ?? 'BASIC';
  if (body.address !== undefined) data.address = body.address;
  const updated = await prisma.restaurant.update({ where: { id: req.params.id }, data, include: { products: { include: { addons: true, variants: true } }, categories: true } });
  res.json(mapRestaurant(updated, updated.products));
}));

// ---- admin stats no formato do frontend (reais) ----
router.get('/admin/stats', authenticate, requireSuperAdmin, asyncHandler(async (_req, res) => {
  const [stores, customers, drivers, orders, pendingOrders, delivered] = await Promise.all([
    prisma.restaurant.count(), prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.driverProfile.count(), prisma.order.count(),
    prisma.order.count({ where: { status: { in: ['RECEIVED', 'AWAITING_CONFIRMATION'] } } }),
    prisma.order.aggregate({ where: { status: 'DELIVERED' }, _sum: { totalCents: true } }),
  ]);
  const revenue = reais(delivered._sum.totalCents ?? 0);
  res.json({ stores, customers, drivers, orders, pending: pendingOrders, revenue, commissions: revenue * 0.1 });
}));

// ---- produtos da loja via /stores (formato do frontend) ----
router.post('/stores/:id/products', authenticate, asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const p = await prisma.product.create({ data: { restaurantId: req.params.id, name: b.name, description: b.description ?? '', priceCents: cents(Number(b.price ?? 0)), photoUrl: b.image ?? '', stock: b.stock ?? 0, active: b.active ?? true } });
  res.status(201).json(mapProduct({ ...p, addons: [], variants: [] }));
}));
router.put('/stores/:id/products/:productId', authenticate, asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const data: any = {};
  if (b.name) data.name = b.name;
  if (b.description !== undefined) data.description = b.description;
  if (b.price !== undefined) data.priceCents = cents(Number(b.price));
  if (b.image !== undefined) data.photoUrl = b.image;
  if (b.stock !== undefined) data.stock = b.stock;
  if (b.active !== undefined) data.active = b.active;
  const p = await prisma.product.update({ where: { id: req.params.productId }, data, include: { addons: true, variants: true } });
  res.json(mapProduct(p));
}));

// ---- loja (/stores = alias de /restaurants) ----
router.get('/stores/:id/orders', authenticate, asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { restaurantId: req.params.id },
    include: { items: true, restaurant: { select: { name: true } }, customer: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders.map(mapOrder));
}));

// ---- entregador ----
router.get('/driver/orders', authenticate, asyncHandler(async (req, res) => {
  const profile = await prisma.driverProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) throw notFound('Perfil de entregador não encontrado');
  const orders = await prisma.order.findMany({
    where: { driverId: profile.id },
    include: { items: true, restaurant: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders.map(mapOrder));
}));
router.post('/driver/orders/:id/accept', authenticate, asyncHandler(async (req, res) => {
  const profile = await prisma.driverProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) throw notFound('Perfil de entregador não encontrado');
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw notFound('Pedido não encontrado');
  if (order.status !== 'READY_PICKUP' || order.driverId) {
    res.status(400).json({ error: 'Esta oferta não está mais disponível' }); return;
  }
  const updated = await prisma.order.update({ where: { id: order.id }, data: { driverId: profile.id, status: 'WAITING_DRIVER' } });
  const full = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true, restaurant: { select: { name: true } } } });
  res.json(mapOrder(full));
}));
router.post('/driver/online', authenticate, asyncHandler(async (req, res) => {
  const { online } = validate(z.object({ online: z.boolean() }), req.body);
  const profile = await prisma.driverProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) throw notFound('Perfil de entregador não encontrado');
  const updated = await prisma.driverProfile.update({ where: { id: profile.id }, data: { online } });
  res.json(updated);
}));

// ---- admin: aliases do frontend ----
router.get('/admin/drivers', authenticate, requireSuperAdmin, asyncHandler(async (_req, res) => {
  const drivers = await prisma.driverProfile.findMany({ include: { user: { select: { id: true, name: true, email: true } } } });
  res.json(drivers.map((d: any) => ({ id: d.userId, name: d.user?.name ?? '', email: d.user?.email ?? '', vehicle: d.vehicle, plate: d.plate, pix: d.pixKey, online: d.online, approved: d.approved, earnings: reais(d.earningsCents ?? 0) })));
}));
router.post('/admin/drivers/:id/approve', authenticate, requireSuperAdmin, asyncHandler(async (req, res) => {
  const { approved } = validate(z.object({ approved: z.boolean() }), req.body);
  const profile = await prisma.driverProfile.findUnique({ where: { userId: req.params.id } });
  if (!profile) throw notFound('Entregador não encontrado');
  const updated = await prisma.driverProfile.update({ where: { id: profile.id }, data: { approved } });
  res.json(updated);
}));
router.post('/admin/restaurants/:id/approve', authenticate, requireSuperAdmin, asyncHandler(async (req, res) => {
  const { approved } = validate(z.object({ approved: z.boolean() }), req.body);
  const updated = await prisma.restaurant.update({ where: { id: req.params.id }, data: { status: approved ? 'APPROVED' : 'BLOCKED' } });
  res.json(updated);
}));
router.get('/admin/coupons', authenticate, requireSuperAdmin, asyncHandler(async (_req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(coupons.map((c) => ({ code: c.code, pct: c.pct ?? 0, active: c.active, global: !c.restaurantId, restaurantId: c.restaurantId ?? undefined })));
}));
router.post('/admin/coupons', authenticate, requireSuperAdmin, asyncHandler(async (req, res) => {
  const data = validate(z.object({ code: z.string().min(3), pct: z.number().int().min(1).max(100), active: z.boolean().optional() }), req.body);
  const coupon = await prisma.coupon.create({ data: { code: data.code.toUpperCase(), pct: data.pct, active: data.active ?? true } });
  res.status(201).json(coupon);
}));
router.get('/admin/customers', authenticate, requireSuperAdmin, asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({ where: { role: 'CUSTOMER' }, select: { id: true, name: true, email: true, phone: true, createdAt: true }, orderBy: { createdAt: 'desc' } });
  res.json(users);
}));
router.put('/admin/banners', authenticate, requireSuperAdmin, asyncHandler(async (req, res) => {
  const { banners } = validate(z.object({ banners: z.array(z.object({ id: z.string().optional(), title: z.string(), active: z.boolean().optional() })) }), req.body);
  for (const b of banners) {
    if (b.id) await prisma.banner.upsert({ where: { id: b.id }, create: { title: b.title, active: b.active ?? true }, update: { title: b.title, active: b.active ?? true } });
    else await prisma.banner.create({ data: { title: b.title, active: b.active ?? true } });
  }
  const all = await prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json(all.map((b) => ({ id: b.id, title: b.title, active: b.active })));
}));

export default router;
