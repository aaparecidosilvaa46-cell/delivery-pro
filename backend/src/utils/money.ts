// Dinheiro: sempre em CENTAVOS (inteiros). Nunca use float para valores.
export function toCents(reais: number): number {
  return Math.round(reais * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/** Formata centavos em pt-BR, ex.: 3390 -> "R$ 33,90" */
export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export interface CartItemInput {
  productId: string;
  quantity: number;
  unitPriceCents: number;
  addons?: { name: string; priceCents: number }[];
  variantPriceCents?: number;
}

export interface CartTotals {
  subtotalCents: number;
  discountCents: number;
  feeCents: number;
  totalCents: number;
}

/**
 * Calcula totais da sacola no SERVIDOR (preços vêm do banco, nunca do cliente).
 * discountPct: 0-100. feeCents: taxa de entrega (0 para retirada).
 */
export function calculateCart(
  items: CartItemInput[],
  opts: { discountPct?: number; discountFixedCents?: number; feeCents?: number } = {},
): CartTotals {
  const subtotalCents = items.reduce((sum, it) => {
    if (!Number.isInteger(it.quantity) || it.quantity <= 0) {
      throw new Error('Quantidade inválida');
    }
    const addons = (it.addons ?? []).reduce((s, a) => s + a.priceCents, 0);
    const unit = it.unitPriceCents + (it.variantPriceCents ?? 0) + addons;
    if (unit < 0) throw new Error('Preço inválido');
    return sum + unit * it.quantity;
  }, 0);

  let discountCents = 0;
  if (opts.discountPct) {
    if (opts.discountPct < 0 || opts.discountPct > 100) throw new Error('Percentual de desconto inválido');
    discountCents = Math.floor((subtotalCents * opts.discountPct) / 100);
  } else if (opts.discountFixedCents) {
    discountCents = Math.min(opts.discountFixedCents, subtotalCents);
  }

  const feeCents = Math.max(0, opts.feeCents ?? 0);
  const totalCents = Math.max(0, subtotalCents - discountCents + feeCents);
  return { subtotalCents, discountCents, feeCents, totalCents };
}

/** Aplica cupom (pct ou fixo) sobre o subtotal. Retorna o desconto em centavos. */
export function applyCoupon(
  subtotalCents: number,
  coupon: { pct?: number | null; fixedCents?: number | null; minOrderCents?: number; active: boolean },
): number {
  if (!coupon.active) return 0;
  if (coupon.minOrderCents && subtotalCents < coupon.minOrderCents) return 0;
  if (coupon.pct) return Math.floor((subtotalCents * coupon.pct) / 100);
  if (coupon.fixedCents) return Math.min(coupon.fixedCents, subtotalCents);
  return 0;
}
