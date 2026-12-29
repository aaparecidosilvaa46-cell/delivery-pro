import { useState } from 'react';
import { money, type Addon, type Product } from '../types';
import { useCart } from '../contexts/CartContext';
import { useToast } from '../contexts/ToastContext';
import Modal from './Modal';

export default function ProductCard({ product, restaurantId }: { product: Product; restaurantId: string }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<string>(product.sizes?.[0]?.name ?? '');
  const [chosenAddons, setChosenAddons] = useState<Addon[]>([]);
  const [notes, setNotes] = useState('');

  const sizePrice = product.sizes?.find((s) => s.name === size)?.price ?? 0;
  const addonsPrice = chosenAddons.reduce((s, a) => s + a.price, 0);
  const unitPrice = (product.promoPrice ?? product.price) + sizePrice + addonsPrice;
  const needsChoice = (product.addons?.length ?? 0) > 0 || (product.sizes?.length ?? 0) > 1;

  const confirmAdd = () => {
    addItem({
      productId: product.id, restaurantId, name: product.name,
      unitPrice, addons: chosenAddons, size: size || undefined, notes: notes.trim() || undefined, image: product.image,
    });
    setOpen(false);
    setChosenAddons([]);
    setNotes('');
    toast('Adicionado à sacola ✅');
  };

  return (
    <>
      <div className="fade-up flex gap-3 border-b-2 border-red-50 py-4 last:border-0 dark:border-neutral-800">
        <div className="min-w-0 flex-1">
          <h3 className="font-black">{product.name}</h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{product.description}</p>
          <p className="mt-1 font-extrabold">
            {product.promoPrice ? (
              <>
                <span className="mr-2 text-sm text-neutral-400 line-through">{money(product.price)}</span>
                <span className="text-brand">{money(product.promoPrice)}</span>
                <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs text-white">PROMO</span>
              </>
            ) : (
              money(product.price)
            )}
          </p>
          <p className="text-xs font-bold text-neutral-400">
            {product.stock <= 0 ? '❌ Esgotado' : product.stock <= 5 ? `⚠️ Só ${product.stock} em estoque` : '✅ Disponível'}
          </p>
          <button
            className="btn-secondary mt-2"
            disabled={product.stock <= 0}
            onClick={() => (needsChoice ? setOpen(true) : confirmAdd())}
          >
            + Adicionar
          </button>
        </div>
        {product.image && (
          <img src={product.image} alt={product.name} loading="lazy" className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow" />
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={`${product.name} — ${money(product.price)}`}>
        {product.sizes && product.sizes.length > 1 && (
          <div className="mb-4">
            <p className="label">Tamanho</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s.name}
                  onClick={() => setSize(s.name)}
                  className={`rounded-full border-2 px-4 py-2 font-bold ${size === s.name ? 'border-brand bg-brand text-white' : 'border-red-100 dark:border-neutral-700'}`}
                >
                  {s.name}{s.price > 0 ? ` (+${money(s.price)})` : ''}
                </button>
              ))}
            </div>
          </div>
        )}
        {product.addons.length > 0 && (
          <div className="mb-4">
            <p className="label">Adicionais</p>
            {product.addons.map((a) => {
              const checked = chosenAddons.some((x) => x.name === a.name);
              return (
                <label key={a.name} className="flex cursor-pointer items-center gap-2 py-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setChosenAddons((prev) => (checked ? prev.filter((x) => x.name !== a.name) : [...prev, a]))}
                    className="h-5 w-5 accent-[#EA1D2C]"
                  />
                  {a.name} (+{money(a.price)})
                </label>
              );
            })}
          </div>
        )}
        <label className="label" htmlFor="prod-notes">Observações</label>
        <textarea id="prod-notes" className="input" rows={2} placeholder="Ex.: sem cebola, ponto da carne..." value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="btn-primary mt-4 w-full" onClick={confirmAdd}>
          Adicionar à sacola — {money(unitPrice)}
        </button>
      </Modal>
    </>
  );
}
