/**
 * SEED DE DEMONSTRAÇÃO — NÃO roda em produção por padrão.
 * Rode manualmente: `npm run seed` (com DATABASE_URL de dev/teste).
 * Dados espelham o app original: 8 categorias, Casa do Smash (Smash Duplo
 * da Casa R$ 33,90 + bacon), Pizzaria do Bairro, cupom BEMVINDO10 (-10%).
 * Contas demo — senha de todas: Demo1234!
 *   superadmin@demo.deliverypro.dev / cliente@demo.deliverypro.dev
 *   loja@demo.deliverypro.dev / entregador@demo.deliverypro.dev
 */
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Demo1234!';

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_DEMO_SEED) {
    throw new Error('Seed de demonstração bloqueado em produção (defina ALLOW_DEMO_SEED=1 para forçar).');
  }
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const [superadmin, customer, owner, driver] = await Promise.all([
    prisma.user.upsert({
      where: { email: 'superadmin@demo.deliverypro.dev' },
      update: {},
      create: { name: 'Admin Demo', email: 'superadmin@demo.deliverypro.dev', passwordHash, role: 'SUPERADMIN' },
    }),
    prisma.user.upsert({
      where: { email: 'cliente@demo.deliverypro.dev' },
      update: {},
      create: { name: 'Cliente Demo', email: 'cliente@demo.deliverypro.dev', passwordHash, role: 'CUSTOMER' },
    }),
    prisma.user.upsert({
      where: { email: 'loja@demo.deliverypro.dev' },
      update: {},
      create: { name: 'Dono da Casa do Smash', email: 'loja@demo.deliverypro.dev', passwordHash, role: 'RESTAURANT_OWNER' },
    }),
    prisma.user.upsert({
      where: { email: 'entregador@demo.deliverypro.dev' },
      update: {},
      create: { name: 'Carlos Entregador', email: 'entregador@demo.deliverypro.dev', passwordHash, role: 'DRIVER' },
    }),
  ]);

  const categories = ['Lanches', 'Pizzas', 'Marmitas', 'Açaí', 'Doces', 'Bebidas', 'Japonesa', 'Saudável'];
  for (const [i, name] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug_restaurantId: { slug: name.toLowerCase(), restaurantId: null } },
      update: {},
      create: { name, slug: name.toLowerCase(), sortOrder: i },
    });
  }

  const smash = await prisma.restaurant.upsert({
    where: { slug: 'casa-do-smash' },
    update: { status: 'APPROVED' },
    create: {
      ownerId: owner.id,
      name: 'Casa do Smash',
      slug: 'casa-do-smash',
      description: 'Smash artesanal, pão brioche e batata crocante.',
      deliveryFeeCents: 500,
      minOrderCents: 2000,
      pixKey: 'smash@pix.com',
      status: 'APPROVED',
      plan: 'PRO',
      commissionPct: 10,
    },
  });

  const pizza = await prisma.restaurant.upsert({
    where: { slug: 'pizzaria-do-bairro' },
    update: { status: 'APPROVED' },
    create: {
      ownerId: owner.id,
      name: 'Pizzaria do Bairro',
      slug: 'pizzaria-do-bairro',
      description: 'Pizza de massa leve, forno a lenha.',
      deliveryFeeCents: 600,
      minOrderCents: 2500,
      pixKey: 'pizza@pix.com',
      status: 'APPROVED',
      plan: 'BASIC',
      commissionPct: 8,
    },
  });

  const smashDuplo = await prisma.product.upsert({
    where: { id: 'seed-smash-duplo' },
    update: {},
    create: {
      id: 'seed-smash-duplo',
      restaurantId: smash.id,
      name: 'Smash Duplo da Casa',
      description: 'Dois smash, queijo cheddar, alface, tomate e molho da casa.',
      priceCents: 3390,
      stock: 20,
      photoUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
      addons: { create: [
        { name: 'Bacon', priceCents: 500 },
        { name: 'Queijo extra', priceCents: 400 },
        { name: 'Ovo', priceCents: 300 },
      ] },
    },
  });
  await prisma.product.upsert({
    where: { id: 'seed-batata' },
    update: {},
    create: {
      id: 'seed-batata', restaurantId: smash.id, name: 'Batata Frita da Casa',
      description: 'Batata crocante com páprica.', priceCents: 1490, stock: 30,
      photoUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400',
      addons: { create: [{ name: 'Cheddar e bacon', priceCents: 600 }] },
    },
  });
  await prisma.product.upsert({
    where: { id: 'seed-margherita' },
    update: {},
    create: {
      id: 'seed-margherita', restaurantId: pizza.id, name: 'Pizza Margherita',
      description: 'Molho de tomate, mussarela e manjericão.', priceCents: 3990, stock: 15,
      photoUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400',
      addons: { create: [{ name: 'Borda recheada', priceCents: 800 }] },
    },
  });
  await prisma.product.upsert({
    where: { id: 'seed-calabresa' },
    update: {},
    create: {
      id: 'seed-calabresa', restaurantId: pizza.id, name: 'Pizza Calabresa',
      description: 'Calabresa, cebola e azeitona.', priceCents: 4290, stock: 15,
      photoUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400',
      addons: { create: [{ name: 'Catupiry', priceCents: 500 }] },
    },
  });
  void smashDuplo;

  await prisma.coupon.upsert({
    where: { code: 'BEMVINDO10' },
    update: { active: true },
    create: { code: 'BEMVINDO10', pct: 10, active: true },
  });

  await prisma.banner.upsert({
    where: { id: 'seed-banner-smash' },
    update: {},
    create: { id: 'seed-banner-smash', title: 'Semana do Smash — 10% OFF com BEMVINDO10', active: true },
  });

  await prisma.driverProfile.upsert({
    where: { userId: driver.id },
    update: { approved: true },
    create: { userId: driver.id, vehicle: 'Moto', plate: 'ABC1D23', pixKey: 'carlos@pix.com', approved: true },
  });

  await prisma.plan.upsert({
    where: { tier: 'BASIC' },
    update: {},
    create: { name: 'Básico', tier: 'BASIC', priceCents: 2900, commissionPct: 8, maxProducts: 50 },
  });
  await prisma.plan.upsert({
    where: { tier: 'PRO' },
    update: {},
    create: { name: 'Pro', tier: 'PRO', priceCents: 4900, commissionPct: 10, maxProducts: 200 },
  });
  await prisma.plan.upsert({
    where: { tier: 'PREMIUM' },
    update: {},
    create: { name: 'Premium', tier: 'PREMIUM', priceCents: 9900, commissionPct: 12 },
  });

  console.log('Seed de demonstração concluído.');
  console.log('Contas demo (senha Demo1234!): superadmin@, cliente@, loja@, entregador@demo.deliverypro.dev');
  void superadmin; void customer;
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
