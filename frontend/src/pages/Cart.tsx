import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../services/api';
import { money } from '../types';

export default function CartPage() {
  const { items, subtotal, discount, coupon, applyCoupon, removeCoupon, changeQty, removeAt, clear, restaurantId } = useCart();
  const { user, demo } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [type, setType] = useState<'entrega' | 'retirada'>('entrega');
  const [address, setAddress] = useState('');
  const [pay, setPay] = useState<'Pix' | 'Dinheiro' | 'Cartão'>('Pix');
  const [sending, setSending] = useState(false);
  const [pixKey, setPixKey] = useState('');

  const fee = useMemo(() => (items.length && type === 'entrega' ? 5 : 0), [items.length, type]);
  const total = subtotal - discount + fee;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    const ok = await applyCoupon(couponCode);
    toast(ok ? `Cupom ${couponCode.toUpperCase()} aplicado: −${coupon ? coupon.pct : ''}% 🎉` : 'Cupom inválido ou expirado.', ok ? 'ok' : 'error');
  };

  const placeOrder = async () => {
    if (!items.length || !restaurantId) return;
    if (type === 'entrega' && !address.trim()) {
      toast('Informe o endereço de entrega.', 'error');
      return;
    }
    setSending(true);
    try {
      const order = await api.createOrder({
        restaurantId,
        items: items.map((i) => ({ productId: i.productId, qty: i.qty, addons: i.addons.map((a) => a.name), size: i.size, notes: i.notes })),
        couponCode: coupon?.code,
        type,
        address: address.trim(),
        pay,
      });
      clear();
      toast(`Pedido ${order.num} criado! 🎉`);
      navigate(`/pedido/${order.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível criar o pedido.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-black">🛍️ Sua sacola</h1>
        <p className="card mt-4 text-neutral-500">Sua sacola está vazia. Volte à tela inicial e adicione um prato.</p>
        <Link to="/" className="btn-primary mt-4 inline-block">← Buscar restaurantes</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24">
      <h1 className="mt-6 text-3xl font-black">🛍️ Sua sacola</h1>
      {demo && <p className="mt-2 rounded-xl bg-amber-100 p-3 text-sm font-bold text-amber-800">Modo demonstração: este pedido não é real e some ao recarregar.</p>}
      <div className="card mt-4">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-3 border-b-2 border-red-50 py-3 last:border-0 dark:border-neutral-800">
            {it.image && <img src={it.image} alt="" className="h-16 w-16 rounded-2xl object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="font-extrabold">{it.name}</p>
              <p className="text-sm text-neutral-500">
                {money(it.unitPrice)} {it.size ? `• ${it.size}` : ''} {it.addons.length ? `• + ${it.addons.map((a) => a.name).join(', ')}` : ''} {it.notes ? `• “${it.notes}”` : ''}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <button onClick={() => changeQty(i, -1)} className="rounded-full bg-red-50 px-2.5 py-0.5 font-black text-brand dark:bg-neutral-800" aria-label="Diminuir">−</button>
                <span className="font-extrabold">{it.qty}</span>
                <button onClick={() => changeQty(i, 1)} className="rounded-full bg-red-50 px-2.5 py-0.5 font-black text-brand dark:bg-neutral-800" aria-label="Aumentar">+</button>
                <button onClick={() => removeAt(i)} className="ml-2 text-sm font-bold text-brand">Remover</button>
              </div>
            </div>
            <strong>{money(it.unitPrice * it.qty)}</strong>
          </div>
        ))}
      </div>

      <div className="card mt-4">
        <label className="label" htmlFor="coupon">Cupom de desconto</label>
        <div className="flex gap-2">
          <input id="coupon" className="input" placeholder="Ex.: BEMVINDO10" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
          <button className="btn-secondary shrink-0" onClick={handleApplyCoupon}>Aplicar</button>
        </div>
        {coupon && (
          <p className="mt-2 font-bold text-green-600">
            ✅ {coupon.code} aplicado (−{coupon.pct}%) <button className="text-brand underline" onClick={removeCoupon}>remover</button>
          </p>
        )}
        <div className="mt-4 space-y-1 font-bold">
          <p className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>
          <p className="flex justify-between text-green-600"><span>Desconto</span><span>−{money(discount)}</span></p>
          <p className="flex justify-between"><span>Taxa de entrega</span><span>{money(fee)}</span></p>
          <p className="flex justify-between border-t-2 border-red-100 pt-2 text-xl font-black dark:border-neutral-700"><span>Total</span><span className="text-brand">{money(total)}</span></p>
        </div>
      </div>

      <div className="card mt-4 space-y-4">
        <div>
          <label className="label" htmlFor="dtype">Entrega ou retirada?</label>
          <select id="dtype" className="input" value={type} onChange={(e) => setType(e.target.value as 'entrega' | 'retirada')}>
            <option value="entrega">Entrega</option>
            <option value="retirada">Retirada no local</option>
          </select>
        </div>
        {type === 'entrega' && (
          <div>
            <label className="label" htmlFor="addr">Endereço de entrega</label>
            <input id="addr" className="input" placeholder="Rua, número, bairro" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        )}
        <div>
          <label className="label" htmlFor="pay">Pagamento</label>
          <select id="pay" className="input" value={pay} onChange={(e) => setPay(e.target.value as 'Pix' | 'Dinheiro' | 'Cartão')}>
            <option value="Pix">Pix</option>
            <option value="Dinheiro">Dinheiro na entrega</option>
            <option value="Cartão">Cartão na entrega</option>
          </select>
        </div>
        {pay === 'Pix' && (
          <div className="rounded-2xl bg-red-50 p-4 dark:bg-red-950">
            <p className="font-extrabold">Pague no Pix da loja</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              A chave Pix da loja aparece na página do restaurante. Envie o comprovante e a loja confirma o Pix no painel dela.
              Seu pedido segue normalmente. <em>Pix sem gateway real nesta versão.</em>
            </p>
            <input className="input mt-2" placeholder="Chave Pix da loja (opcional, p/ conferência)" value={pixKey} onChange={(e) => setPixKey(e.target.value)} />
          </div>
        )}
        {!user && (
          <p className="rounded-2xl bg-amber-50 p-3 text-sm font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Você não está logado — o pedido será criado como visitante. <Link className="underline" to="/login">Entrar</Link> ou <Link className="underline" to="/cadastro">criar conta</Link> para acompanhar no histórico.
          </p>
        )}
        <button className="btn-primary w-full" onClick={placeOrder} disabled={sending}>
          {sending ? 'Enviando pedido...' : `Finalizar pedido — ${money(total)}`}
        </button>
      </div>
    </main>
  );
}
