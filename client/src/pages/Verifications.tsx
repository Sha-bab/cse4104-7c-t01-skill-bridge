import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';

type Row = { id?: string; _id?: string; name: string; email: string; role: string; institutional_id?: string };

export default function Verifications() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/admin/users', { params: { verification_status: 'pending', limit: 100 } })
      .then((r) => setRows(r.data.data))
      .catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);

  const decide = async (id: string, action: 'approve' | 'reject') => {
    const reason = action === 'reject' ? window.prompt('Reason for rejection')?.trim() : undefined;
    if (action === 'reject' && !reason) return;
    setError('');
    try {
      await api.post(`/admin/verifications/${id}/${action}`, reason ? { reason } : undefined);
      load();
    } catch (e) { setError(errorText(e)); }
  };

  return (
    <section className="space-y-3">
      <h1>ID verifications</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {!rows && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p className="card">No accounts are waiting for approval.</p>}
      {rows?.map((u) => {
        const id = (u.id ?? u._id)!;
        return (
          <div key={id} className="card flex flex-wrap items-center justify-between gap-3">
            <div><b>{u.name}</b><p className="text-ink-soft">{u.role}, {u.institutional_id ?? 'no ID'}, {u.email}</p></div>
            <div className="flex gap-2">
              <button className="btn" onClick={() => decide(id, 'approve')}>Approve</button>
              <button className="btn-outline" onClick={() => decide(id, 'reject')}>Reject</button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
