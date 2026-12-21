import { useCallback, useEffect, useState } from 'react';
import { api, errorText, openPdf } from '../services/api';
import { courseOf } from '../components/ui';

export default function NoteApprovals() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/admin/resources/pending', { params: { limit: 50 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);
  const act = async (fn: () => Promise<unknown>) => { setError(''); try { await fn(); load(); } catch (e) { setError(errorText(e)); } };
  const reject = (id: string) => {
    const reason = window.prompt('Reason for rejection')?.trim();
    if (reason) act(() => api.post(`/admin/resources/${id}/reject`, { reason }));
  };
  return (
    <section className="space-y-3">
      <h1>Note approvals</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {rows?.length === 0 && <p className="card">No notes are waiting for review.</p>}
      {rows?.map((r) => (
        <div key={r._id} className="card flex flex-wrap items-center justify-between gap-3">
          <div><b>{r.title}</b><p className="text-ink-soft">{courseOf(r)}</p></div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={() => act(() => openPdf(`/admin/resources/${r._id}/file`, r.title, false))}>Preview</button>
            <button className="btn" onClick={() => act(() => api.post(`/admin/resources/${r._id}/approve`))}>Approve</button>
            <button className="btn-outline" onClick={() => reject(r._id)}>Reject</button>
          </div>
        </div>
      ))}
    </section>
  );
}
