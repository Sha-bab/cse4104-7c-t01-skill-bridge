import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, refresh, setToken, Session, User } from '../services/api';

type Auth = {
  user: User | null; loading: boolean;
  login: (path: string, identifier: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};
const Ctx = createContext<Auth>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    refresh().then((s) => setUser(s.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const login = async (path: string, identifier: string, password: string) => {
    const s: Session = (await api.post(path, { identifier, password })).data.data;
    setToken(s.access_token);
    setUser(s.user);
    return s.user;
  };
  const logout = async () => {
    await api.post('/auth/logout').catch(() => {});
    setToken(null);
    setUser(null);
  };
  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}
