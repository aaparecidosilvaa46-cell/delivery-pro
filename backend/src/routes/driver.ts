import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { badRequest, forbidden, notFound } from '../middleware/errorHandler';
import { requireRole } from '../middleware/rbac';
import { auditLog } from '../utils/audit';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();

async function myProfile(userId: string) {
  const profile = await prisma.driverProfile.findUnique({ where: { userId } });
  if (!profile) throw notFound('Perfil de entregador não encontrado. Crie-o em /api/driver/profile.');
  return profile;
}

/** Cria/atualiza o perfil do entregador (veículo, placa, chave Pix). */
router.post('/profile', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  const data = validate(z.object({
    vehicle: z.string().optional(),
    plate: z.string().optional(),
    pixKey: z.string().optional(),
  }), req.body);
  const profile = await prisma.driverProfile.upsert({
    where: { userId: req.user!.id },
    create: { userId: req.user!.id, ...data },
    update: data,
  });
  res.status(201).json(profile);
}));

router.get('/profile', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  res.json(await myProfile(req.user!.id));
}));

/** Ofertas disponíveis: pedidos prontos para coleta sem entregador. */
router.get('/offers', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  const profile = await myProfile(req.user!.id);
  if (!profile.approved) throw forbidden('Seu cadastro de entregador ainda não foi aprovado pelo Admin');
  if (!profile.online) throw forbidden('Você está offline. Ative o modo online para receber ofertas');
  const offers = await prisma.order.findMany({
    where: { status: 'READY_PICKUP', driverId: null },
    include: { items: true, restaurant: { select: { id: true, name: true, address: true } } },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });
  res.json({ data: offers });
}));

router.post('/offers/:id/accept', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  const profile = await myProfile(req.user!.id);
  if (!profile.approved) throw forbidden('Seu cadastro ainda não foi aprovado');
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw notFound('Pedido não encontrado');
  if (order.status !== 'READY_PICKUP' || order.driverId) {
    throw badRequest('Esta oferta não está mais disponível');
  }
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { driverId: profile.id, status: 'WAITING_DRIVER' },
  });
  await auditLog({ userId: req.user!.id, action: 'driver.accept_offer', entity: 'Order', entityId: order.id });
  res.json(updated);
}));

router.post('/offers/:id/decline', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw notFound('Pedido não encontrado');
  await auditLog({ userId: req.user!.id, action: 'driver.decline_offer', entity: 'Order', entityId: order.id });
  res.json({ ok: true, message: 'Oferta recusada' });
}));

router.patch('/online', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  const { online } = validate(z.object({ online: z.boolean() }), req.body);
  const profile = await myProfile(req.user!.id);
  const updated = await prisma.driverProfile.update({ where: { id: profile.id }, data: { online } });
  res.json(updated);
}));

router.get('/earnings', authenticate, requireRole('DRIVER'), asyncHandler(async (req, res) => {
  const profile = await myProfile(req.user!.id);
  const delivered = await prisma.order.findMany({
    where: { driverId: profile.id, status: 'DELIVERED' },
    select: { id: true, number: true, totalCents: true, feeCents: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({
    earningsCents: profile.earningsCents,
    deliveries: delivered.length,
    history: delivered,
  });
}));

export default router;
