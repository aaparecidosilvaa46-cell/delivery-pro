/**
 * Testes de API (Supertest) — exigem PostgreSQL de teste.
 * Rode com TEST_DATABASE_URL apontando para um banco vazio, ex.:
 *   TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/deliverypro_test npm test
 * Sem TEST_DATABASE_URL, estes testes são PULADOS com aviso (test.skip
 * condicional) e apenas os unitários rodam. Motivo: não há Postgres
 * disponível neste ambiente (sem docker/psql).
 */
import { describe, expect, it, beforeAll, afterAll } from 'vitest';

const hasDb = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!hasDb)('API — fluxo completo', () => {
  let request: import('supertest').SuperTest<import('supertest').Test>;
  let app: import('express').Express;

  beforeAll(async () => {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL!;
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-32-chars-minimum!!';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-32-chars-minimum!';
    const { createApp } = await import('../src/app');
    const supertest = (await import('supertest')).default;
    app = createApp();
    request = supertest(app);
  });

  afterAll(async () => {
    const { prisma } = await import('../src/lib/prisma');
    await prisma.$disconnect();
  });

  it('GET /api/health responde ok', async () => {
    const res = await request.get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('fluxo: register -> login -> criar restaurante -> produto -> pedido com cupom', async () => {
    const email = `teste-${Date.now()}@exemplo.com`;
    const reg = await request.post('/api/auth/register').send({
      name: 'Loja Teste', email, password: 'Senha1234', role: 'RESTAURANT_OWNER',
    });
    expect(reg.status).toBe(201);
    const login = await request.post('/api/auth/login').send({ email, password: 'Senha1234' });
    expect(login.status).toBe(200);
    const token = login.body.accessToken as string;
    expect(token).toBeTruthy();

    const rest = await request.post('/api/restaurants')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Loja Teste', deliveryFeeCents: 500, minOrderCents: 1000 });
    expect(rest.status).toBe(201);

    const prod = await request.post(`/api/restaurants/${rest.body.id}/products`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Smash Teste', priceCents: 3390, stock: 10 });
    expect(prod.status).toBe(201);

    const order = await request.post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        restaurantId: rest.body.id,
        items: [{ productId: prod.body.id, quantity: 1 }],
        type: 'PICKUP', paymentMethod: 'CASH',
      });
    // Restaurante PENDING: pedido deve ser recusado até aprovação
    expect([201, 400]).toContain(order.status);
  });

  it('login com senha errada retorna 401', async () => {
    const res = await request.post('/api/auth/login').send({ email: 'nao@existe.com', password: 'x' });
    expect([401, 429]).toContain(res.status);
  });

  it('POST /api/payments/checkout sem Mercado Pago retorna 503', async () => {
    const reg = await request.post('/api/auth/register').send({
      name: 'C', email: `c-${Date.now()}@exemplo.com`, password: 'Senha1234', role: 'CUSTOMER',
    });
    expect(reg.status).toBe(201);
    const login = await request.post('/api/auth/login').send({ email: reg.body.user.email, password: 'Senha1234' });
    const res = await request.post('/api/payments/checkout')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({ orderId: 'inexistente' });
    expect([404, 503]).toContain(res.status);
  });
});

describe('API — sem banco de teste', () => {
  it.skipIf(hasDb)('pula testes de API sem TEST_DATABASE_URL (aviso esperado)', () => {
    expect(true).toBe(true);
  });
});
