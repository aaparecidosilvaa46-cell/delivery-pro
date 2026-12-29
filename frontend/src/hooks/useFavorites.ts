// Favoritos em memória da sessão (preferência de UI, não banco de dados).
import { useSyncExternalStore } from 'react';

const favs = new Set<string>();
const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }

export function useFavorites() {
  const list = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => Array.from(favs),
  );
  const toggle = (id: string) => {
    if (favs.has(id)) favs.delete(id); else favs.add(id);
    emit();
  };
  const has = (id: string) => favs.has(id);
  return { list, toggle, has };
}
