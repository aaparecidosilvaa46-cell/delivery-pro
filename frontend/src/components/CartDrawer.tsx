import { Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { money } from '../types';

export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, count, subtotal, changeQty, removeAt } = useCart();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" aria-label="Sacola">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <aside className="fade-up absolute bottom-0 right-0 top-0 flex w-full max-w-md flex-col bg-white shadow-2xl dark:bg-neutral-900">
        <div className="flex items-center justify-between border-b-2 border-red-100 p-4 dark:border-neutral-800">
          <h2 className="text-xl font-black">🛍️ Sua sacola ({count})</h2>
          <button onClick={onClose} aria-label="Fechar sacola" className="rounded-full bg-red-50 px-3 py-1.5 font-black text-brand dark:bg-neutral-800">✕</button>
        </div>
        <div className="flex-1 overflow-auto p-4">
          {items.length === 0 ? (
            <p className="text-neutral-500">Sua sacola está vazia. Volte à tela inicial e adicione um prato.</p>
          ) : (
            items.map((it, i) => (
              <div key={i} className="mb-3 flex items-center gap-3 rounded-2xl border border-red-100 p-3 dark:border-neutral-800">
                {it.image && <img src={it.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold">{it.name}</p>
                  <p className="text-sm text-neutral-500">
                    {money(it.unitPrice)} {it.size ? `• ${it.size}` : ''} {it.addons.length ? `• + ${it.addons.map((a) => a.name).join(', ')}` : ''}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <button onClick={() => changeQty(i, -1)} className="rounded-full bg-red-50 px-2.5 py-0.5 font-black text-brand dark:bg-neutral-800" aria-label="Diminuir quantidade">−</button>
                    <span className="font-extrabold">{it.qty}</span>
                    <button onClick={() => changeQty(i, 1)} className="rounded-full bg-red-50 px-2.5 py-0.5 font-black text-brand dark:bg-neutral-800" aria-label="Aumentar quantidade">+</button>
                    <button onClick={() => removeAt(i)} className="ml-2 text-sm font-bold text-brand">Remover</button>
                  </div>
                </div>
                <strong>{money(it.unitPrice * it.qty)}</strong>
              </div>
            ))
          )}
        </div>
        <div className="border-t-2 border-red-100 p-4 dark:border-neutral-800">
          <p className="mb-3 flex justify-between text-lg font-black"><span>Subtotal</span><span>{money(subtotal)}</span></p>
          <Link to="/sacola" onClick={onClose} className="btn-primary block w-full text-center">
            Ir para o checkout →
          </Link>
        </div>
      </aside>
    </div>
  );
}
