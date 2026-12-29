import type { NextFunction, Request, Response } from 'express';
import { forbidden } from './errorHandler';

/** Exige um dos papéis informados. */
export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(forbidden('Não autenticado'));
    if (!roles.includes(req.user.role)) return next(forbidden('Você não tem permissão para esta ação'));
    next();
  };
}

export const requireSuperAdmin = requireRole('SUPERADMIN');
export const requireRestaurant = requireRole('RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN');
export const requireDriver = requireRole('DRIVER', 'SUPERADMIN');

/**
 * Isolamento entre lojas (função pura, testável sem banco):
 * o dono só acessa o próprio restaurante; SUPERADMIN acessa qualquer um.
 */
export function canAccessRestaurant(user: { id: string; role: string }, ownerId: string): boolean {
  if (user.role === 'SUPERADMIN') return true;
  return user.id === ownerId;
}

export function assertRestaurantAccess(user: { id: string; role: string }, ownerId: string): void {
  if (!canAccessRestaurant(user, ownerId)) {
    throw forbidden('Este restaurante pertence a outro usuário');
  }
}
