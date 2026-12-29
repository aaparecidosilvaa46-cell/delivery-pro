import { describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import { applyCoupon, calculateCart, formatBRL, toCents } from '../src/utils/money';
import {
  ALLOWED_TRANSITIONS, canTransition, CANCELLABLE_STATES, isTerminal, ORDER_FLOW,
} from '../src/utils/orderStateMachine';
import { canAccessRestaurant } from '../src/middleware/rbac';
import { parsePagination } from '../src/utils/pagination';

describe('money — cálculo de sacola/cupom (centavos, sem float)', () => {
  it('soma itens com adicionais e variante', () => {
    const t = calculateCart([
      { productId: 'p1', quantity: 2, unitPriceCents: 3390, addons: [{ name: 'Bacon', priceCents: 500 }] },
      { productId: 'p2', quantity: 1, unitPriceCents: 1490 },
    ], { feeCents: 500 });
    // (3390+500)*2 + 1490 = 9270; +500 taxa = 9770
    expect(t.subtotalCents).toBe(9270);
    expect(t.totalCents).toBe(9770);
  });

  it('BEMVINDO10 dá -10% do subtotal', () => {
    const t = calculateCart(
      [{ productId: 'p1', quantity: 1, unitPriceCents: 3390 }],
      { discountPct: 10, feeCents: 500 },
    );
    expect(t.discountCents).toBe(339);
    expect(t.totalCents).toBe(3390 - 339 + 500);
  });

  it('cupom fixo não deixa o total negativo', () => {
    const d = applyCoupon(1000, { pct: null, fixedCents: 5000, active: true });
    expect(d).toBe(1000);
  });

  it('cupom inativo ou abaixo do mínimo não aplica', () => {
    expect(applyCoupon(5000, { pct: 10, active: false })).toBe(0);
    expect(applyCoupon(1000, { pct: 10, active: true, minOrderCents: 2000 })).toBe(0);
  });

  it('retirada não cobra taxa', () => {
    const t = calculateCart([{ productId: 'p1', quantity: 1, unitPriceCents: 3390 }], { feeCents: 0 });
    expect(t.feeCents).toBe(0);
    expect(t.totalCents).toBe(3390);
  });

  it('rejeita quantidade inválida', () => {
    expect(() => calculateCart([{ productId: 'p1', quantity: 0, unitPriceCents: 100 }])).toThrow();
  });

  it('formata R$ 33,90', () => {
    expect(formatBRL(3390)).toContain('33,90');
    expect(toCents(33.9)).toBe(3390);
  });
});

describe('orderStateMachine — máquina de estados do pedido', () => {
  it('segue o fluxo completo RECEIVED -> ... -> DELIVERED', () => {
    expect(ORDER_FLOW).toEqual([
      'RECEIVED', 'AWAITING_CONFIRMATION', 'ACCEPTED', 'PREPARING',
      'READY_PICKUP', 'WAITING_DRIVER', 'OUT_FOR_DELIVERY', 'DELIVERED',
    ]);
    for (let i = 0; i < ORDER_FLOW.length - 1; i++) {
      expect(canTransition(ORDER_FLOW[i], ORDER_FLOW[i + 1])).toBe(true);
    }
  });

  it('não permite pular etapas nem voltar', () => {
    expect(canTransition('RECEIVED', 'PREPARING')).toBe(false);
    expect(canTransition('DELIVERED', 'PREPARING')).toBe(false);
    expect(canTransition('PREPARING', 'ACCEPTED')).toBe(false);
  });

  it('cancelamento só a partir de estados iniciais', () => {
    expect(canTransition('RECEIVED', 'CANCELLED')).toBe(true);
    expect(canTransition('READY_PICKUP', 'CANCELLED')).toBe(true);
    expect(canTransition('OUT_FOR_DELIVERY', 'CANCELLED')).toBe(false);
    expect(canTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(CANCELLABLE_STATES).not.toContain('OUT_FOR_DELIVERY');
  });

  it('DELIVERED e CANCELLED são terminais', () => {
    expect(isTerminal('DELIVERED')).toBe(true);
    expect(isTerminal('CANCELLED')).toBe(true);
    expect(isTerminal('PREPARING')).toBe(false);
    expect(ALLOWED_TRANSITIONS.DELIVERED).toEqual([]);
  });
});

describe('rbac — isolamento entre lojas (função pura)', () => {
  const owner = { id: 'owner-1', role: 'RESTAURANT_OWNER' };
  const other = { id: 'owner-2', role: 'RESTAURANT_OWNER' };
  const admin = { id: 'admin-1', role: 'SUPERADMIN' };

  it('dono acessa o próprio restaurante', () => {
    expect(canAccessRestaurant(owner, 'owner-1')).toBe(true);
  });
  it('dono NÃO acessa restaurante de outro (403)', () => {
    expect(canAccessRestaurant(other, 'owner-1')).toBe(false);
  });
  it('superadmin acessa qualquer restaurante', () => {
    expect(canAccessRestaurant(admin, 'owner-1')).toBe(true);
    expect(canAccessRestaurant(admin, 'owner-2')).toBe(true);
  });
});

describe('pagination', () => {
  it('valores padrão e limites', () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 20 });
    expect(parsePagination({ page: '2', limit: '10' })).toEqual({ page: 2, limit: 10 });
    expect(() => parsePagination({ page: 0 })).toThrow();
    expect(() => parsePagination({ limit: 101 })).toThrow();
  });
});

describe('bcrypt — hash de senha (substitui o hash simples do app original)', () => {
  it('hash verifica a senha e difere a cada vez (salt)', async () => {
    const hash1 = await bcrypt.hash('Demo1234!', 10);
    const hash2 = await bcrypt.hash('Demo1234!', 10);
    expect(hash1).not.toBe(hash2);
    expect(await bcrypt.compare('Demo1234!', hash1)).toBe(true);
    expect(await bcrypt.compare('senha-errada', hash1)).toBe(false);
  });
});
