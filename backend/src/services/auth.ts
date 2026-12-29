import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { hashPassword, hashToken, signAccessToken, signRefreshToken, storeRefreshToken, verifyPassword } from '../middleware/auth';
import { badRequest, conflict, unauthorized } from '../middleware/errorHandler';
import { auditLog } from '../utils/audit';

export async function registerUser(input: { name: string; email: string; password: string; role?: string; phone?: string }) {
  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) throw conflict('Já existe uma conta com este e-mail');
  // Ninguém se cadastra como SUPERADMIN pela API pública.
  const role = input.role === 'DRIVER' || input.role === 'RESTAURANT_OWNER' || input.role === 'CUSTOMER'
    ? input.role
    : 'CUSTOMER';
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      role: role as 'DRIVER' | 'RESTAURANT_OWNER' | 'CUSTOMER',
      phone: input.phone,
    },
    select: { id: true, name: true, email: true, role: true },
  });
  await auditLog({ userId: user.id, action: 'auth.register', entity: 'User', entityId: user.id });
  return user;
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.active) throw unauthorized('E-mail ou senha inválidos');
  if (!(await verifyPassword(password, user.passwordHash))) throw unauthorized('E-mail ou senha inválidos');
  const authUser = { id: user.id, email: user.email, name: user.name, role: user.role };
  const accessToken = signAccessToken(authUser);
  const refreshToken = signRefreshToken(authUser);
  await storeRefreshToken(user.id, refreshToken);
  await auditLog({ userId: user.id, action: 'auth.login', entity: 'User', entityId: user.id });
  return { user: authUser, accessToken, refreshToken };
}

/** Rotação de refresh token: o antigo é revogado e um novo é emitido. */
export async function rotateRefreshToken(oldToken: string) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(oldToken, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
  } catch {
    throw unauthorized('Refresh token inválido ou expirado');
  }
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(oldToken) } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw unauthorized('Refresh token inválido ou expirado');
  }
  const user = await prisma.user.findUnique({
    where: { id: String(payload.sub) },
    select: { id: true, email: true, name: true, role: true, active: true },
  });
  if (!user || !user.active) throw unauthorized('Usuário inválido');
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  const authUser = { id: user.id, email: user.email, name: user.name, role: user.role };
  const accessToken = signAccessToken(authUser);
  const refreshToken = signRefreshToken(authUser);
  await storeRefreshToken(user.id, refreshToken);
  return { user: authUser, accessToken, refreshToken };
}

/**
 * Recuperação de senha: gera token, salva o HASH + expiração (1h) e registra log.
 * NÃO envia e-mail real (não há provedor configurado). A resposta é sempre
 * genérica para não revelar se o e-mail existe. Em produção, ligar um
 * provedor (ex.: Resend/SES) e enviar o link com o token retornado aqui
 * apenas em ambiente de desenvolvimento.
 */
export async function requestPasswordReset(email: string): Promise<{ token: string | null }> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return { token: null };
  const token = crypto.randomBytes(32).toString('hex');
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetTokenHash: crypto.createHash('sha256').update(token).digest('hex'),
      resetTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  await auditLog({ userId: user.id, action: 'auth.forgot_password', entity: 'User', entityId: user.id });
  return { token };
}

export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await prisma.user.findFirst({
    where: { resetTokenHash: tokenHash, resetTokenExpiresAt: { gt: new Date() } },
  });
  if (!user) throw badRequest('Token inválido ou expirado');
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword), resetTokenHash: null, resetTokenExpiresAt: null },
  });
  await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  await auditLog({ userId: user.id, action: 'auth.reset_password', entity: 'User', entityId: user.id });
}
