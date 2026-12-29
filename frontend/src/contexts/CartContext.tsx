import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { CartItem, Coupon } from '../types';
import { api } from '../services/api';

interface CartCtx {
  items: CartItem[];
  restaurantId: string | null;
  coupon: Coupon | null;
  addItem: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  removeAt: (index: number) => void;
  changeQty: (index: number, delta: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  discount: number;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
}
const Ctx = createContext<CartCtx>({
  items: [], restaurantId: null, coupon: null,
  addItem: () => {}, removeAt: () => {}, changeQty: () => {}, clear: () => {},
  count: 0, subtotal: 0, discount: 0,
  applyCoupon: async () => false, removeCoupon: () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);

  const restaurantId = items[0]?.restaurantId ?? null;
  const count = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);
  const subtotal = useMemo(() => items.reduce((s, i) => s + i.unitPrice * i.qty, 0), [items]);
  const discount = useMemo(() => (coupon ? (subtotal * coupon.pct) / 100 : 0), [coupon, subtotal]);

  const addItem = useCallback((item: Omit<CartItem, 'qty'>, qty = 1) => {
    setItems((prev) => {
      // Sacola de um restaurante por vez (regra do original)
      const base = prev.length && prev[0].restaurantId !== item.restaurantId ? [] : prev;
      const key = (x: CartItem) =>
        x.productId + '|' + (x.size ?? '') + '|' + x.addons.map((a) => a.name).sort().join(',') + '|' + (x.notes ?? '');
      const idx = base.findIndex((x) => key(x) === key({ ...item, qty: 1 }));
      if (idx >= 0) {
        const next = [...base];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...base, { ...item, qty }];
    });
  }, []);

  const removeAt = useCallback((index: number) => setItems((prev) => prev.filter((_, i) => i !== index)), []);
  const changeQty = useCallback((index: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((it, i) => (i === index ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0),
    );
  }, []);
  const clear = useCallback(() => { setItems([]); setCoupon(null); }, []);

  const applyCoupon = useCallback(async (code: string) => {
    const c = await api.validateCoupon(code.trim());
    if (!c) return false;
    setCoupon(c);
    return true;
  }, []);
  const removeCoupon = useCallback(() => setCoupon(null), []);

  return (
    <Ctx.Provider value={{ items, restaurantId, coupon, addItem, removeAt, changeQty, clear, count, subtotal, discount, applyCoupon, removeCoupon }}>
      {children}
    </Ctx.Provider>
  );
}

export const useCart = () => useContext(Ctx);
