import type { NextFunction, Request, Response } from 'express';

export class HttpError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFound(message = 'Recurso não encontrado') {
  return new HttpError(404, message, 'NOT_FOUND');
}
export function badRequest(message: string) {
  return new HttpError(400, message, 'BAD_REQUEST');
}
export function unauthorized(message = 'Não autenticado') {
  return new HttpError(401, message, 'UNAUTHORIZED');
}
export function forbidden(message = 'Acesso negado') {
  return new HttpError(403, message, 'FORBIDDEN');
}
export function conflict(message: string) {
  return new HttpError(409, message, 'CONFLICT');
}

/** Erros padronizados: sempre { error: string }. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor', code: 'INTERNAL_ERROR' });
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'Rota não encontrada', code: 'NOT_FOUND' });
}
