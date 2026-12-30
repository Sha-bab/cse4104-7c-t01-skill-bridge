import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { useRealtime } from '../context/Realtime';
import { idOf } from '../components/ui';

const target = (n: any) => {
  const id = idOf(n.related_id);
  switch (n.related_type) {
    case 'resource': return '/my-notes';
    case 'skill_request': return `/skills/${id}`;
    case 'session': return '/skills';
    case 'message': return '/chat';
    default: return undefined;
  }
};
const label = (n: any): string => n.message ?? n.title ?? String(n.notification_type ?? 'notification').replace(/_/g, ' ');

export default function Notifications() {
  const { unread, setUnread } = useRealtime();
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/notifications', { params: { limit: 50 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load, unread]);

  const read = async (n: any) => {
    if (n.is_read) return;
    try { await api.patch(`/notifications/${n._id}/read`); setUnread(Math.max(0, unread - 1)); } catch { /* ignore */ }
  };
  const readAll = async () => { try { await api.post('/notifications/read-all'); setUnread(0); load(); } catch (e) { setError(errorText(e)); } };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between"><h1>Notifications</h1>
        <button className="btn-outline" onClick={readAll} disabled={!unread}>Mark all as read</button></div>
      {error && <p role="alert" className="error">{error}</p>}
      {rows?.length === 0 && <p className="card">You're all caught up.</p>}
      {rows?.map((n) => {
        const to = target(n);
        const body = <><span className="capitalize">{label(n)}</span>
          <span className="block text-xs text-ink-soft">{new Date(n.created_at).toLocaleString()}{!n.is_read && ' · Unread'}</span></>;
        const cls = `card block ${n.is_read ? '' : 'border-bridge font-semibold'}`;
        return to ? <Link key={n._id} to={to} className={cls} onClick={() => read(n)}>{body}</Link>
          : <button key={n._id} className={`${cls} w-full text-left`} onClick={() => read(n)}>{body}</button>;
      })}
    </section>
  );
}
