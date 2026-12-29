import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface Toast {
  id: number;
  msg: string;
  kind: 'ok' | 'error' | 'info';
}
interface ToastCtx {
  toast: (msg: string, kind?: Toast['kind']) => void;
  toasts: Toast[];
  dismiss: (id: number) => void;
}
const Ctx = createContext<ToastCtx>({ toast: () => {}, toasts: [], dismiss: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((msg: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg, kind }]);
    setTimeout(() => dismiss(id), 3500);
  }, [dismiss]);
  return <Ctx.Provider value={{ toast, toasts, dismiss }}>{children}</Ctx.Provider>;
}

export const useToast = () => useContext(Ctx);

export function Toasts() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2 px-4 w-full max-w-md pointer-events-none">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismiss(t.id)}
          className={`pointer-events-auto w-full rounded-full px-5 py-3.5 font-extrabold text-white shadow-xl fade-up ${
            t.kind === 'error' ? 'bg-brand' : t.kind === 'info' ? 'bg-neutral-900 dark:bg-neutral-700' : 'bg-green-600'
          }`}
        >
          {t.msg}
        </button>
      ))}
    </div>
  );
}
