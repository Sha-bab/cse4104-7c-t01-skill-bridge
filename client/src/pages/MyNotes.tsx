import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { courseOf, StatusChip, statusOf } from '../components/ui';

export default function MyNotes() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/resources/mine', { params: { limit: 50 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e))); }, []);
  return (
    <section className="space-y-3">
      <h1>My notes</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {rows?.length === 0 && <p className="card">You haven't uploaded anything yet. <Link className="underline" to="/notes/upload">Upload your first note</Link>.</p>}
      {rows?.map((r) => (
        <div key={r._id} className="card flex flex-wrap items-center justify-between gap-2">
          <div><b>{r.title}</b><p className="text-ink-soft">{courseOf(r)}</p>
            {statusOf(r) === 'rejected' && <p className="text-danger">Rejected: {r.rejection_reason}</p>}</div>
          <StatusChip status={statusOf(r)} />
        </div>
      ))}
    </section>
  );
}
