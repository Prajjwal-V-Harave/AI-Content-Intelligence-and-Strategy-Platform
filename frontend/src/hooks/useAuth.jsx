import { createContext, useContext, useEffect, useState, useCallback } from 'react'; import { api, tokenStore } from '../services/api';
const Ctx = createContext(null); export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); const [loading, setLoading] = useState(!!tokenStore.get());
  useEffect(() => { if (!tokenStore.get()) return; api.me().then((r) => setUser(r.data)).catch(() => tokenStore.clear()).finally(() => setLoading(false)); }, []);
  useEffect(() => { const f = () => setUser(null); window.addEventListener('auth:logout', f); return () => window.removeEventListener('auth:logout', f); }, []);
  const finish = (r) => { tokenStore.set(r.data.token); setUser(r.data.user); };
  const login = useCallback(async (b) => finish(await api.login(b)), []);
  const register = useCallback(async (b) => finish(await api.register(b)), []);
  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);
  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
