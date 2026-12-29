import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiRateLimit } from './middleware/rateLimit';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import compatRoutes from './routes/compat';
import couponsRoutes from './routes/coupons';
import driverRoutes from './routes/driver';
import ordersRoutes from './routes/orders';
import paymentsRoutes from './routes/payments';
import restaurantsRoutes from './routes/restaurants';
import { prisma } from './lib/prisma';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiRateLimit);

  app.get('/api/health', async (_req, res) => {
    let db = 'down';
    try {
      await prisma.$queryRaw`SELECT 1`;
      db = 'up';
    } catch {
      db = 'down';
    }
    res.json({ status: db === 'up' ? 'ok' : 'degraded', db, uptime: process.uptime(), version: '1.0.0' });
  });

  // Camada de compatibilidade com o frontend (formato do app original:
  // reais, status em português, /stores, /orders/mine...). Montada antes
  // das rotas canônicas; a API canônica continua valendo para clientes novos.
  app.use('/api', compatRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/restaurants', restaurantsRoutes);
  app.use('/api/stores', restaurantsRoutes);
  app.use('/api/coupons', couponsRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/driver', driverRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/payments', paymentsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
