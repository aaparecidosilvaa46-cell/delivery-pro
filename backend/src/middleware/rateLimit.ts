import rateLimit from 'express-rate-limit';

/** Login: 5 tentativas por 15 minutos por IP (exigência do projeto). */
export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Tente novamente em 15 minutos.', code: 'TOO_MANY_REQUESTS' },
});

/** Limite geral da API: 300 requisições por 15 minutos por IP. */
export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Tente novamente mais tarde.', code: 'TOO_MANY_REQUESTS' },
});
