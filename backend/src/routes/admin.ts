import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { notFound } from '../middleware/errorHandler';
import { requireSuperAdmin } from '../middleware/rbac';
import { auditLog } from '../utils/audit';
import { parsePagination, paginate, prismaPagination } from '../utils/pagination';
import { getOrdersReport, ordersToCsv, ordersToPdf, ordersToXlsx } from '../services/reports';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();
router.use(authenticate, requireSuperAdmin);

router.get('/stats', asyncHandler(async (_req, res) => {
  const [restaurants, customers, drivers, orders, pendingRestaurants, pendingDrivers, delivered] = await Promise.all([
    prisma.restaurant.count(),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.driverProfile.count(),
    prisma.order.count(),
    prisma.restaurant.count({ where: { status: 'PENDING' } }),
    prisma.driverProfile.count({ where: { approved: false } }),
    prisma.order.aggregate({
      where: { status: 'DELIVERED' },
      _sum: { totalCents: true },
    }),
  ]);
  const revenueCents = delivered._sum.totalCents ?? 0;
  const commissions = await prisma.restaurant.findMany({ select: { commissionPct: true } });
  const avgCommission = commissions.length
    ? commissions.reduce((s, r) => s + Number(r.commissionPct), 0) / commissions.length
    : 0;
  res.json({
    restaurants,
    customers,
    drivers,
    orders,
    pendingRestaurants,
    pendingDrivers,
    revenueCents,
    estimatedCommissionsCents: Math.round((revenueCents * avgCommission) / 100),
  });
}));

router.patch('/restaurants/:id/approve', asyncHandler(async (req, res) => {
  const r = await prisma.restaurant.findUnique({ where: { id: req.params.id } });
  if (!r) throw notFound('Restaurante não encontrado');
  const updated = await prisma.restaurant.update({ where: { id: r.id }, data: { status: 'APPROVED' } });
  await auditLog({ userId: req.user!.id, action: 'admin.approve_restaurant', entity: 'Restaurant', entityId: r.id });
  res.json(updated);
}));

router.patch('/restaurants/:id/block', asyncHandler(async (req, res) => {
  const r = await prisma.restaurant.findUnique({ where: { id: req.params.id } });
  if (!r) throw notFound('Restaurante não encontrado');
  const updated = await prisma.restaurant.update({ where: { id: r.id }, data: { status: 'BLOCKED' } });
  await auditLog({ userId: req.user!.id, action: 'admin.block_restaurant', entity: 'Restaurant', entityId: r.id });
  res.json(updated);
}));

router.patch('/drivers/:id/approve', asyncHandler(async (req, res) => {
  const d = await prisma.driverProfile.findUnique({ where: { id: req.params.id } });
  if (!d) throw notFound('Entregador não encontrado');
  const updated = await prisma.driverProfile.update({ where: { id: d.id }, data: { approved: true } });
  await auditLog({ userId: req.user!.id, action: 'admin.approve_driver', entity: 'DriverProfile', entityId: d.id });
  res.json(updated);
}));

router.get('/users', asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const role = req.query.role as string | undefined;
  const where = role ? { role: role as never } : {};
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where, ...prismaPagination(page, limit),
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  res.json(paginate(items, total, page, limit));
}));

router.get('/logs', asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const action = req.query.action as string | undefined;
  const where = action ? { action } : {};
  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where, ...prismaPagination(page, limit),
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  res.json(paginate(items, total, page, limit));
}));

const reportQuery = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  restaurantId: z.string().optional(),
});

router.get('/reports/orders.csv', asyncHandler(async (req, res) => {
  const q = validate(reportQuery, req.query);
  const rows = await getOrdersReport({ from: q.from ? new Date(q.from) : undefined, to: q.to ? new Date(q.to) : undefined, restaurantId: q.restaurantId });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="pedidos.csv"');
  res.send(ordersToCsv(rows));
}));

router.get('/reports/orders.xlsx', asyncHandler(async (req, res) => {
  const q = validate(reportQuery, req.query);
  const rows = await getOrdersReport({ from: q.from ? new Date(q.from) : undefined, to: q.to ? new Date(q.to) : undefined, restaurantId: q.restaurantId });
  const buf = await ordersToXlsx(rows);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="pedidos.xlsx"');
  res.send(buf);
}));

router.get('/reports/orders.pdf', asyncHandler(async (req, res) => {
  const q = validate(reportQuery, req.query);
  const rows = await getOrdersReport({ from: q.from ? new Date(q.from) : undefined, to: q.to ? new Date(q.to) : undefined, restaurantId: q.restaurantId });
  const buf = await ordersToPdf(rows);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="pedidos.pdf"');
  res.send(buf);
}));

export default router;
