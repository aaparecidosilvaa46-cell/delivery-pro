import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { badRequest } from '../middleware/errorHandler';

/** Valida req.body/query/params com Zod; erro vira 400 {error}. */
export function validate<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const first = result.error.issues[0];
    throw badRequest(`Validação: ${first.path.join('.') || 'campo'} — ${first.message}`);
  }
  return result.data;
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}
