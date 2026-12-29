import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { forbidden, notFound } from '../middleware/errorHandler';
import { auditLog } from '../utils/audit';
import { parsePagination, paginate, prismaPagination } from '../utils/pagination';
import { changeOrderStatus, createOrder } from '../services/orders';
import { canTransition, type OrderStatus } from '../utils/orderStateMachine';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();

const createOrderSchema = z.object({
  restaurantId: z.string().min(1),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(50),
    addons: z.array(z.object({ addonId: z.string().min(1) })).optional(),
    variantId: z.string().optional(),
  })).min(1).max(50),
  type: z.enum(['DELIVERY', 'PICKUP']).default('DELIVERY'),
  paymentMethod: z.enum(['PIX', 'CARD', 'CASH']),
  couponCode: z.string().optional(),
  address: z.record(z.unknown()).optional(),
  notes: z.string().max(500).optional(),
});

router.post('/', authenticate, asyncHandler(async (req, res) => {
  const data = validate(createOrderSchema, req.body);
  const order = await createOrder(req.user!.id, { ...data, type: data.type ?? 'DELIVERY' });
  res.status(201).json(order);
}));

/** Lista por papel: cliente vê os seus; restaurante os seus; entregador os atribuídos/disponíveis; superadmin todos. */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const user = req.user!;
  let where: Record<string, unknown> = {};
  if (user.role === 'CUSTOMER') where = { customerId: user.id };
  else if (user.role === 'RESTAURANT_OWNER' || user.role === 'STAFF') {
    where = { restaurant: { ownerId: user.id } };
  } else if (user.role === 'DRIVER') {
    const profile = await prisma.driverProfile.findUnique({ where: { userId: user.id } });
    where = profile
      ? { OR: [{ driverId: profile.id }, { status: 'READY_PICKUP', driverId: null }] }
      : { driverId: '__none__' };
  }
  const status = req.query.status as string | undefined;
  if (status) where.status = status;
  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where, ...prismaPagination(page, limit),
      include: { items: true, restaurant: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  res.json(paginate(items, total, page, limit));
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: true, payments: true, restaurant: { select: { id: true, name: true, ownerId: true } } },
  });
  if (!order) throw notFound('Pedido não encontrado');
  const user = req.user!;
  const allowed =
    user.role === 'SUPERADMIN' ||
    (user.role === 'CUSTOMER' && order.customerId === user.id) ||
    ((user.role === 'RESTAURANT_OWNER' || user.role === 'STAFF') && order.restaurant.ownerId === user.id) ||
    (user.role === 'DRIVER' && order.driverId !== null);
  if (!allowed) throw forbidden('Você não tem acesso a este pedido');
  res.json(order);
}));

router.patch('/:id/status', authenticate, asyncHandler(async (req, res) => {
  const { status } = validate(z.object({ status: z.enum([
    'RECEIVED', 'AWAITING_CONFIRMATION', 'ACCEPTED', 'PREPARING', 'READY_PICKUP',
    'WAITING_DRIVER', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED',
  ]) }), req.body);
  const updated = await changeOrderStatus(req.params.id, status as OrderStatus, req.user!);
  res.json(updated);
}));

/**
 * SSE: acompanhamento do pedido em tempo real (polling do banco a cada 3s).
 * GET /api/orders/:id/stream — emite `data: {"status": ...}` a cada mudança.
 * Se o cliente não suportar SSE, use GET /api/orders/:id (polling documentado).
 */
router.get('/:id/stream', authenticate, asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw notFound('Pedido não encontrado');
  const user = req.user!;
  const allowed =
    user.role === 'SUPERADMIN' ||
    order.customerId === user.id ||
    (user.role === 'DRIVER');
  if (!allowed) throw forbidden('Você não tem acesso a este pedido');

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  let lastStatus: string | null = null;
  const send = async () => {
    const current = await prisma.order.findUnique({
      where: { id: req.params.id },
      select: { id: true, number: true, status: true, paymentStatus: true, updatedAt: true },
    });
    if (!current) { res.write('event: closed\ndata: {"closed":true}\n\n'); clearInterval(timer); res.end(); return; }
    if (current.status !== lastStatus) {
      lastStatus = current.status;
      res.write(`data: ${JSON.stringify(current)}\n\n`);
    }
    if (current.status === 'DELIVERED' || current.status === 'CANCELLED') {
      clearInterval(timer);
      res.write('event: closed\ndata: {"closed":true}\n\n');
      res.end();
    }
  };
  const timer = setInterval(() => { send().catch(() => undefined); }, 3000);
  req.on('close', () => clearInterval(timer));
  await send();
}));

export default router;
