import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, checkHealth, isDemoMode, onDemoModeChange } from '../services/api';
import type { User } from '../types';

interface AuthCtx {
  user: User | null;
  demo: boolean;
  apiDown: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string; role: string; phone?: string }) => Promise<void>;
  logout: () => void;
  loading: boolean;
}
const Ctx = createContext<AuthCtx>({
  user: null, demo: false, apiDown: false,
  login: async () => {}, register: async () => {}, logout: () => {}, loading: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [demo, setDemo] = useState(isDemoMode());
  const [apiDown, setApiDown] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkHealth().then((ok) => setApiDown(!ok));
    return onDemoModeChange(setDemo);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const data = await api.login(email, password);
      setUser(data.user);
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: { name: string; email: string; password: string; role: string; phone?: string }) => {
    setLoading(true);
    try {
      const data = await api.register(payload);
      setUser(data.user);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    api.logout();
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, demo, apiDown, login, register, logout, loading }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
