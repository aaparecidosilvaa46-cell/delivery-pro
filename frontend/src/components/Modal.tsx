import type { ReactNode } from 'react';

export default function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fade-up max-h-[90vh] w-full max-w-lg overflow-auto rounded-3xl border-t-8 border-brand bg-white p-6 shadow-2xl dark:bg-neutral-900">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h3 className="text-xl font-black">{title}</h3>
          <button onClick={onClose} aria-label="Fechar" className="rounded-full bg-red-50 px-3 py-1.5 font-black text-brand dark:bg-neutral-800">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
