import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth';
import { createCheckout, handleWebhook } from '../services/mercadopago';
import { asyncHandler, validate } from '../utils/validate';

const router = Router();

router.post('/checkout', authenticate, asyncHandler(async (req, res) => {
  const { orderId } = validate(z.object({ orderId: z.string().min(1) }), req.body);
  const result = await createCheckout(orderId);
  res.json(result);
}));

/**
 * Webhook do Mercado Pago. O Mercado Pago envia JSON; a validação de
 * assinatura (x-signature) é feita quando MERCADOPAGO_WEBHOOK_SECRET existe.
 * O pedido só vira PAID após confirmação consultada na API do gateway.
 */
router.post('/webhook/mercadopago', asyncHandler(async (req, res) => {
  const signature = req.headers['x-signature'] as string | undefined;
  const result = await handleWebhook(req.body, signature, req.query as Record<string, unknown>);
  res.json(result);
}));

export default router;
