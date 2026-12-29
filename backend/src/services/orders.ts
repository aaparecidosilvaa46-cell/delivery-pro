import { prisma } from '../lib/prisma';
import { badRequest, forbidden, notFound } from '../middleware/errorHandler';
import { applyCoupon, calculateCart } from '../utils/money';
import { canTransition, type OrderStatus } from '../utils/orderStateMachine';
import { auditLog } from '../utils/audit';

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
  addons?: { addonId: string }[];
  variantId?: string;
}

export interface CreateOrderInput {
  restaurantId: string;
  items: CreateOrderItemInput[];
  type: 'DELIVERY' | 'PICKUP';
  paymentMethod: 'PIX' | 'CARD' | 'CASH';
  couponCode?: string;
  address?: Record<string, unknown>;
  notes?: string;
}

/**
 * Cria o pedido validando PREÇOS NO SERVIDOR: busca produtos, adicionais e
 * variantes no banco e recalcula subtotal/desconto/taxa/total. O cliente
 * nunca informa valores — só IDs e quantidades.
 */
export async function createOrder(customerId: string, input: CreateOrderInput) {
  const restaurant = await prisma.restaurant.findUnique({ where: { id: input.restaurantId } });
  if (!restaurant) throw notFound('Restaurante não encontrado');
  if (restaurant.status !== 'APPROVED') throw badRequest('Restaurante não está aprovado/aberto para pedidos');
  if (!input.items.length) throw badRequest('O pedido precisa de ao menos 1 item');

  const productIds = input.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, restaurantId: restaurant.id, active: true },
    include: { addons: true, variants: true },
  });
  if (products.length !== productIds.length) throw badRequest('Um ou mais produtos não existem ou estão indisponíveis');

  const cartItems = input.items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!;
    if (product.stock < item.quantity) throw badRequest(`Estoque insuficiente: ${product.name}`);
    const addons = (item.addons ?? []).map((a) => {
      const addon = product.addons.find((x) => x.id === a.addonId && x.active);
      if (!addon) throw badRequest(`Adicional inválido para ${product.name}`);
      return { name: addon.name, priceCents: addon.priceCents };
    });
    let variantPriceCents = 0;
    let variantName: string | undefined;
    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId && v.active);
      if (!variant) throw badRequest(`Variação inválida para ${product.name}`);
      variantPriceCents = variant.priceCents;
      variantName = variant.name;
    }
    return {
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      unitPriceCents: product.priceCents,
      addons,
      variantPriceCents,
      variantName,
      totalCents: 0,
    };
  });

  let discountCents = 0;
  let couponCode: string | undefined;
  if (input.couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: input.couponCode.toUpperCase() } });
    if (coupon && coupon.active && (!coupon.restaurantId || coupon.restaurantId === restaurant.id)) {
      const subtotal = cartItems.reduce(
        (s, it) => s + (it.unitPriceCents + it.variantPriceCents + it.addons.reduce((a, x) => a + x.priceCents, 0)) * it.quantity,
        0,
      );
      discountCents = applyCoupon(subtotal, coupon);
      if (discountCents > 0) couponCode = coupon.code;
    }
  }

  const feeCents = input.type === 'DELIVERY' ? restaurant.deliveryFeeCents : 0;
  const totals = calculateCart(
    cartItems.map((it) => ({
      productId: it.productId,
      quantity: it.quantity,
      unitPriceCents: it.unitPriceCents,
      addons: it.addons,
      variantPriceCents: it.variantPriceCents,
    })),
    { discountFixedCents: discountCents, feeCents },
  );
  if (totals.totalCents < restaurant.minOrderCents) {
    throw badRequest(`Pedido mínimo de ${restaurant.name}: R$ ${(restaurant.minOrderCents / 100).toFixed(2).replace('.', ',')}`);
  }

  const number = `DP-${Math.floor(100000 + Math.random() * 899999)}`;
  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        number,
        customerId,
        restaurantId: restaurant.id,
        status: 'RECEIVED',
        type: input.type,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'PENDING',
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        feeCents: totals.feeCents,
        totalCents: totals.totalCents,
        couponCode,
        address: input.address as never,
        notes: input.notes,
        items: {
          create: cartItems.map((it) => ({
            productId: it.productId,
            name: it.name,
            unitPriceCents: it.unitPriceCents,
            quantity: it.quantity,
            addons: it.addons as never,
            variantName: it.variantName,
            totalCents:
              (it.unitPriceCents + it.variantPriceCents + it.addons.reduce((a, x) => a + x.priceCents, 0)) * it.quantity,
          })),
        },
      },
      include: { items: true },
    });
    // Baixa de estoque
    for (const it of cartItems) {
      await tx.product.update({ where: { id: it.productId }, data: { stock: { decrement: it.quantity } } });
    }
    await tx.payment.create({
      data: {
        orderId: created.id,
        gateway: input.paymentMethod === 'PIX' ? 'mercadopago' : 'manual',
        status: 'PENDING',
        amountCents: totals.totalCents,
        method: input.paymentMethod,
      },
    });
    return created;
  });

  await auditLog({ userId: customerId, action: 'orders.create', entity: 'Order', entityId: order.id, details: { number, totalCents: order.totalCents } as never });
  return order;
}

export async function changeOrderStatus(
  orderId: string,
  to: OrderStatus,
  actor: { id: string; role: string },
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: { select: { ownerId: true } } },
  });
  if (!order) throw notFound('Pedido não encontrado');
  if (!canTransition(order.status, to)) {
    throw badRequest(`Transição inválida: ${order.status} -> ${to}`);
  }
  // Isolamento: dono só muda pedidos do próprio restaurante; cliente só cancela os seus.
  if (actor.role === 'RESTAURANT_OWNER' && order.restaurant.ownerId !== actor.id) {
    throw forbidden('Este pedido pertence a outro restaurante');
  }
  if (actor.role === 'CUSTOMER' && order.customerId !== actor.id) {
    throw forbidden('Este pedido não é seu');
  }
  if (actor.role === 'DRIVER' && to !== 'CANCELLED') {
    if (order.driverId) {
      const profile = await prisma.driverProfile.findFirst({ where: { userId: actor.id } });
      if (!profile || profile.id !== order.driverId) throw forbidden('Este pedido não foi atribuído a você');
    }
  }
  const updated = await prisma.order.update({ where: { id: orderId }, data: { status: to } });
  await auditLog({ userId: actor.id, action: 'orders.status', entity: 'Order', entityId: orderId, details: { from: order.status, to } as never });
  return updated;
}
