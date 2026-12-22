import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { api, getToken, refresh } from '../services/api';
import { useAuth } from './AuthContext';

type Rt = { socket: Socket | null; unread: number; setUnread: (n: number) => void; toast: string };
const Ctx = createContext<Rt>({ socket: null, unread: 0, setUnread: () => {}, toast: '' });
export const useRealtime = () => useContext(Ctx);

const origin = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState('');
  const timer = useRef<number>();
  const on = !!user && user.role !== 'admin' && user.verification_status === 'verified';

  useEffect(() => {
    if (!on) { setSocket(null); setUnread(0); return; }
    api.get('/notifications', { params: { is_read: 'false', limit: 1 } })
      .then((r) => setUnread(r.data.meta?.total ?? 0)).catch(() => {});
    const s = io(origin, { withCredentials: true, auth: (cb) => cb({ token: getToken() }) });
    let retried = false;
    s.on('connect_error', async () => { // access token may have expired
      if (retried) return;
      retried = true;
      try { await refresh(); s.connect(); } catch { /* login screen handles it */ }
    });
    s.on('connect', () => { retried = false; });
    s.on('notification:new', (n: any) => {
      setUnread((u) => u + 1);
      setToast(n?.message ?? n?.title ?? 'You have a new notification');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setToast(''), 4000);
    });
    setSocket(s);
    return () => { s.close(); };
  }, [on]);

  return <Ctx.Provider value={{ socket, unread, setUnread, toast }}>{children}</Ctx.Provider>;
}
