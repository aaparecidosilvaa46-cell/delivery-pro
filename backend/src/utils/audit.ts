import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export async function auditLog(data: {
  userId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  details?: Prisma.InputJsonValue;
  ip?: string;
}) {
  try {
    await prisma.auditLog.create({ data });
  } catch (err) {
    console.error('Falha ao registrar AuditLog:', err);
  }
}
