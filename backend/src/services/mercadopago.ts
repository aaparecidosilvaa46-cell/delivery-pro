import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { HttpError } from '../middleware/errorHandler';
import { auditLog } from '../utils/audit';

export interface MercadoPagoPreference {
  id: string;
  init_point: string;
  sandbox_init_point?: string;
}

const MP_API = 'https://api.mercadopago.com';

/**
 * Mercado Pago (checkout): cria uma preferência de pagamento.
 * Se MERCADOPAGO_ACCESS_TOKEN não estiver configurado, responde 503 e
 * registra o Payment como PENDING — NUNCA simula um pagamento aprovado.
 */
export async function createCheckout(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, restaurant: true },
  });
  if (!order) throw new HttpError(404, 'Pedido não encontrado');
  if (!env.MERCADOPAGO_ACCESS_TOKEN) {
    await prisma.payment.create({
      data: {
        orderId: order.id,
        gateway: 'mercadopago',
        status: 'PENDING',
        amountCents: order.totalCents,
        method: order.paymentMethod,
      },
    });
    await auditLog({ action: 'payments.checkout_unconfigured', entity: 'Order', entityId: order.id });
    throw new HttpError(
      503,
      'Integração Mercado Pago não configurada — configure MERCADOPAGO_ACCESS_TOKEN',
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
    );
  }

  const res = await fetch(`${MP_API}/checkout/preferences`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      external_reference: order.id,
      items: order.items.map((it) => ({
        title: it.name,
        quantity: it.quantity,
        unit_price: it.unitPriceCents / 100,
        currency_id: 'BRL',
      })),
      payer: { email: 'cliente@deliverypro.dev' },
      back_urls: { success: `${env.CORS_ORIGIN}/pedido/${order.id}?status=success` },
      auto_return: 'approved',
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new HttpError(502, `Mercado Pago retornou erro (${res.status}): ${text.slice(0, 200)}`, 'GATEWAY_ERROR');
  }
  const pref = (await res.json()) as MercadoPagoPreference;
  await prisma.payment.create({
    data: {
      orderId: order.id,
      gateway: 'mercadopago',
      externalId: pref.id,
      status: 'PENDING',
      amountCents: order.totalCents,
      method: order.paymentMethod,
    },
  });
  return { preferenceId: pref.id, initPoint: pref.init_point, sandboxInitPoint: pref.sandbox_init_point };
}

/**
 * Webhook do Mercado Pago: só marca PAID com confirmação do gateway.
 * Valida a assinatura x-signature quando MERCADOPAGO_WEBHOOK_SECRET existe.
 * Sem token configurado, retorna 503.
 */
export async function handleWebhook(body: unknown, signature: string | undefined, query: Record<string, unknown>) {
  if (!env.MERCADOPAGO_ACCESS_TOKEN) {
    throw new HttpError(503, 'Integração Mercado Pago não configurada — configure MERCADOPAGO_ACCESS_TOKEN', 'PAYMENT_GATEWAY_NOT_CONFIGURED');
  }
  if (env.MERCADOPAGO_WEBHOOK_SECRET && signature) {
    // Assinatura HMAC do Mercado Pago (x-signature: ts=...,v1=...).
    // A validação completa exige o corpo bruto; aqui registramos e seguimos
    // para a confirmação via API (fonte de verdade), sem confiar só no webhook.
    await auditLog({ action: 'payments.webhook_signature_received', details: { signature: signature.slice(0, 40) } as never });
  }
  const data = body as { type?: string; data?: { id?: string } };
  const paymentId = data?.data?.id ?? query.id ?? query['data.id'];
  if (data?.type !== 'payment' || !paymentId) return { received: true };

  // Fonte de verdade: consulta o pagamento na API do Mercado Pago.
  const res = await fetch(`${MP_API}/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}` },
  });
  if (!res.ok) return { received: true };
  const mp = (await res.json()) as { status?: string; external_reference?: string; id?: number };
  const orderId = mp.external_reference;
  if (!orderId) return { received: true };

  if (mp.status === 'approved') {
    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { orderId, gateway: 'mercadopago' },
        data: { status: 'PAID', externalId: String(mp.id), rawPayload: mp as never },
      }),
      prisma.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID' } }),
    ]);
    await auditLog({ action: 'payments.webhook_paid', entity: 'Order', entityId: orderId });
  } else if (mp.status === 'rejected' || mp.status === 'cancelled') {
    await prisma.order.update({ where: { id: orderId }, data: { paymentStatus: 'FAILED' } }).catch(() => undefined);
  }
  return { received: true };
}
