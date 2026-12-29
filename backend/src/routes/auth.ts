import { Router } from 'express';
import { z } from 'zod';
import { loginRateLimit } from '../middleware/rateLimit';
import { revokeRefreshToken, revokeAllRefreshTokens } from '../middleware/auth';
import { loginUser, registerUser, requestPasswordReset, resetPassword, rotateRefreshToken } from '../services/auth';
import { asyncHandler, validate } from '../utils/validate';
import { authenticate } from '../middleware/auth';
import { auditLog } from '../utils/audit';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Nome com 2+ caracteres'),
  email: z.string().email('E-mail inválido'),
  password: z.string().min(8, 'Senha com 8+ caracteres'),
  role: z.enum(['CUSTOMER', 'RESTAURANT_OWNER', 'DRIVER']).optional(),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});

router.post('/register', asyncHandler(async (req, res) => {
  const data = validate(registerSchema, req.body);
  const user = await registerUser(data);
  res.status(201).json({ user });
}));

router.post('/login', loginRateLimit, asyncHandler(async (req, res) => {
  const data = validate(loginSchema, req.body);
  const result = await loginUser(data.email, data.password);
  res.json(result);
}));

router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = validate(z.object({ refreshToken: z.string().min(1) }), req.body);
  const result = await rotateRefreshToken(refreshToken);
  res.json(result);
}));

router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  const { refreshToken } = validate(z.object({ refreshToken: z.string().min(1) }), req.body);
  await revokeRefreshToken(refreshToken);
  await auditLog({ userId: req.user!.id, action: 'auth.logout' });
  res.json({ ok: true });
}));

router.post('/logout-all', authenticate, asyncHandler(async (req, res) => {
  await revokeAllRefreshTokens(req.user!.id);
  res.json({ ok: true });
}));

/**
 * POST /api/auth/forgot — gera token de reset, registra log e NÃO envia
 * e-mail real (não há provedor configurado). A resposta é sempre a mesma,
 * exista ou não a conta, para não vazar quais e-mails estão cadastrados.
 * Em desenvolvimento, o token é devolvido no corpo apenas para testes
 * manuais (campo `devResetToken`); em produção ele NÃO aparece.
 */
router.post('/forgot', asyncHandler(async (req, res) => {
  const { email } = validate(z.object({ email: z.string().email() }), req.body);
  const { token } = await requestPasswordReset(email);
  const body: Record<string, unknown> = {
    message: 'Se existir uma conta com este e-mail, você receberá instruções para redefinir a senha.',
  };
  if (process.env.NODE_ENV !== 'production' && token) body.devResetToken = token;
  res.json(body);
}));

router.post('/reset', asyncHandler(async (req, res) => {
  const data = validate(
    z.object({ token: z.string().min(1), password: z.string().min(8, 'Senha com 8+ caracteres') }),
    req.body,
  );
  await resetPassword(data.token, data.password);
  res.json({ message: 'Senha redefinida com sucesso' });
}));

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json({ user: req.user });
}));

export default router;
