import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { badRequest, forbidden, notFound } from '../middleware/errorHandler';
import { assertRestaurantAccess, requireRole } from '../middleware/rbac';
import { auditLog } from '../utils/audit';
import { parsePagination, paginate, prismaPagination } from '../utils/pagination';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'loja';

const restaurantSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
  coverUrl: z.string().url().optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  phone: z.string().optional(),
  pixKey: z.string().optional(),
  deliveryFeeCents: z.number().int().min(0).optional(),
  minOrderCents: z.number().int().min(0).optional(),
  openingHours: z.record(z.unknown()).optional(),
  deliveryArea: z.string().optional(),
});

/** Público: só restaurantes APROVADOS aparecem na vitrine. */
router.get('/', asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const where = { status: 'APPROVED' as const };
  const [total, items] = await Promise.all([
    prisma.restaurant.count({ where }),
    prisma.restaurant.findMany({
      where,
      ...prismaPagination(page, limit),
      orderBy: { name: 'asc' },
      select: {
        id: true, name: true, slug: true, description: true, logoUrl: true, coverUrl: true,
        deliveryFeeCents: true, minOrderCents: true, city: true, phone: true,
      },
    }),
  ]);
  res.json(paginate(items, total, page, limit));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const r = await prisma.restaurant.findUnique({ where: { id: req.params.id } });
  if (!r || r.status !== 'APPROVED') throw notFound('Restaurante não encontrado');
  res.json(r);
}));

router.post('/', authenticate, requireRole('RESTAURANT_OWNER', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const data = validate(restaurantSchema, req.body);
  const slug = slugify(data.name);
  const existing = await prisma.restaurant.findUnique({ where: { slug } });
  if (existing) throw badRequest('Já existe uma loja com este nome/slug');
  const r = await prisma.restaurant.create({
    data: { ...data, slug, ownerId: req.user!.id, status: 'PENDING', openingHours: data.openingHours as never },
  });
  await auditLog({ userId: req.user!.id, action: 'restaurants.create', entity: 'Restaurant', entityId: r.id });
  res.status(201).json(r);
}));

router.put('/:id', authenticate, requireRole('RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const r = await prisma.restaurant.findUnique({ where: { id: req.params.id } });
  if (!r) throw notFound('Restaurante não encontrado');
  assertRestaurantAccess(req.user!, r.ownerId);
  const data = validate(restaurantSchema.partial(), req.body);
  const updated = await prisma.restaurant.update({
    where: { id: r.id },
    data: { ...data, openingHours: data.openingHours as never },
  });
  await auditLog({ userId: req.user!.id, action: 'restaurants.update', entity: 'Restaurant', entityId: r.id });
  res.json(updated);
}));

// ---- Produtos (isolamento: só o dono da loja ou SUPERADMIN) ----
const productSchema = z.object({
  categoryId: z.string().optional(),
  name: z.string().min(2),
  description: z.string().optional(),
  priceCents: z.number().int().min(0),
  stock: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
  photoUrl: z.string().url().optional().or(z.literal('')),
  addons: z.array(z.object({ name: z.string().min(1), priceCents: z.number().int().min(0) })).optional(),
  variants: z.array(z.object({ name: z.string().min(1), priceCents: z.number().int().min(0) })).optional(),
});

async function loadRestaurantOr404(id: string) {
  const r = await prisma.restaurant.findUnique({ where: { id } });
  if (!r) throw notFound('Restaurante não encontrado');
  return r;
}

router.get('/:id/products', asyncHandler(async (req, res) => {
  const r = await loadRestaurantOr404(req.params.id);
  if (r.status !== 'APPROVED') throw notFound('Restaurante não encontrado');
  const { page, limit } = parsePagination(req.query);
  const where = { restaurantId: r.id, active: true };
  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where, ...prismaPagination(page, limit),
      include: { addons: true, variants: true },
      orderBy: { name: 'asc' },
    }),
  ]);
  res.json(paginate(items, total, page, limit));
}));

router.post('/:id/products', authenticate, requireRole('RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const r = await loadRestaurantOr404(req.params.id);
  assertRestaurantAccess(req.user!, r.ownerId);
  const data = validate(productSchema, req.body);
  const p = await prisma.product.create({
    data: {
      restaurantId: r.id,
      categoryId: data.categoryId,
      name: data.name,
      description: data.description,
      priceCents: data.priceCents,
      stock: data.stock ?? 0,
      active: data.active ?? true,
      photoUrl: data.photoUrl || undefined,
      addons: data.addons ? { create: data.addons } : undefined,
      variants: data.variants ? { create: data.variants } : undefined,
    },
    include: { addons: true, variants: true },
  });
  await auditLog({ userId: req.user!.id, action: 'products.create', entity: 'Product', entityId: p.id });
  res.status(201).json(p);
}));

router.put('/:id/products/:productId', authenticate, requireRole('RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const r = await loadRestaurantOr404(req.params.id);
  assertRestaurantAccess(req.user!, r.ownerId);
  const p = await prisma.product.findUnique({ where: { id: req.params.productId } });
  if (!p || p.restaurantId !== r.id) throw notFound('Produto não encontrado');
  const data = validate(productSchema.partial(), req.body);
  const updated = await prisma.product.update({
    where: { id: p.id },
    data: {
      categoryId: data.categoryId, name: data.name, description: data.description,
      priceCents: data.priceCents, stock: data.stock, active: data.active,
      photoUrl: data.photoUrl || undefined,
    },
  });
  res.json(updated);
}));

router.delete('/:id/products/:productId', authenticate, requireRole('RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'), asyncHandler(async (req, res) => {
  const r = await loadRestaurantOr404(req.params.id);
  assertRestaurantAccess(req.user!, r.ownerId);
  const p = await prisma.product.findUnique({ where: { id: req.params.productId } });
  if (!p || p.restaurantId !== r.id) throw notFound('Produto não encontrado');
  // Soft delete: desativa em vez de apagar (preserva histórico de pedidos).
  await prisma.product.update({ where: { id: p.id }, data: { active: false } });
  await auditLog({ userId: req.user!.id, action: 'products.delete', entity: 'Product', entityId: p.id });
  res.json({ ok: true });
}));

export default router;
