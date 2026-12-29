import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { notFound } from '../middleware/errorHandler';
import { requireRole } from '../middleware/rbac';
import { auditLog } from '../utils/audit';
import { parsePagination, paginate, prismaPagination } from '../utils/pagination';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();

const couponSchema = z.object({
  code: z.string().min(3).max(30),
  restaurantId: z.string().optional(),
  pct: z.number().int().min(1).max(100).optional(),
  fixedCents: z.number().int().min(1).optional(),
  active: z.boolean().optional(),
  startsAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  maxUses: z.number().int().min(1).optional(),
  minOrderCents: z.number().int().min(0).optional(),
}).refine((d) => d.pct || d.fixedCents, { message: 'Informe pct (1-100) ou fixedCents' });

/** Público: valida um cupom pelo código (usado na sacola). */
router.get('/validate/:code', asyncHandler(async (req, res) => {
  const coupon = await prisma.coupon.findUnique({ where: { code: req.params.code.toUpperCase() } });
  if (!coupon || !coupon.active) throw notFound('Cupom inválido ou inativo');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw notFound('Cupom expirado');
  if (coupon.maxUses && coupon.uses >= coupon.maxUses) throw notFound('Cupom esgotado');
  res.json(coupon);
}));

router.get('/', authenticate, requireRole('RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const where = req.user!.role === 'SUPERADMIN'
    ? {}
    : { restaurant: { ownerId: req.user!.id } };
  const [total, items] = await Promise.all([
    prisma.coupon.count({ where }),
    prisma.coupon.findMany({ where, ...prismaPagination(page, limit), orderBy: { createdAt: 'desc' } }),
  ]);
  res.json(paginate(items, total, page, limit));
}));

router.post('/', authenticate, requireRole('RESTAURANT_OWNER', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const data = validate(couponSchema, req.body);
  if (data.restaurantId && req.user!.role !== 'SUPERADMIN') {
    const r = await prisma.restaurant.findUnique({ where: { id: data.restaurantId } });
    if (!r || r.ownerId !== req.user!.id) throw notFound('Restaurante não encontrado');
  }
  const coupon = await prisma.coupon.create({
    data: {
      code: data.code.toUpperCase(),
      restaurantId: data.restaurantId,
      pct: data.pct,
      fixedCents: data.fixedCents,
      active: data.active ?? true,
      startsAt: data.startsAt ? new Date(data.startsAt) : undefined,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
      maxUses: data.maxUses,
      minOrderCents: data.minOrderCents ?? 0,
    },
  });
  await auditLog({ userId: req.user!.id, action: 'coupons.create', entity: 'Coupon', entityId: coupon.id });
  res.status(201).json(coupon);
}));

export default router;
