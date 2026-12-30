import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { courseOf, Icon, PageHeader, StatusChip, statusOf } from '../components/ui';
import MyAiNotesSection from '../components/MyAiNotesSection';

export default function MyNotes() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/resources/mine', { params: { limit: 50 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e))); }, []);
  return (
    <section className="space-y-4">
      <PageHeader title="My notes" sub="Track what you uploaded and whether an admin approved it.">
        <Link className="btn-outline no-underline" to="/notes">Notes library</Link>
        <Link className="btn no-underline !text-white" to="/notes/upload"><Icon name="upload_file" /> Upload note</Link>
      </PageHeader>
      {error && <p role="alert" className="error">{error}</p>}
      {rows?.length === 0 && <p className="card">You haven't uploaded anything yet. <Link className="underline" to="/notes/upload">Upload your first note</Link>.</p>}
      {!!rows?.length && <div className="card overflow-x-auto !p-0">
        <table className="w-full text-left">
          <thead className="text-xs uppercase tracking-wider text-ink-soft"><tr>{['Note', 'Status', 'Uploaded', 'Action'].map((h) => <th key={h} scope="col" className="px-5 py-3.5">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => {
            const s = statusOf(r);
            return (
              <tr key={r._id} className="border-t border-blush-border align-top hover:bg-blush-page">
                <td className="px-5 py-4"><b>{r.title}</b><br /><span className="text-ink-soft">{courseOf(r)}</span>
                  {s === 'rejected' && <p className="mt-1 text-danger"><Icon name="error" className="!text-base" /> Rejected: {r.rejection_reason}</p>}</td>
                <td className="px-5 py-4"><StatusChip status={s} /></td>
                <td className="px-5 py-4 text-ink-soft">{r.created_at && new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-4">{s === 'approved' ? <Link className="font-semibold underline" to={`/notes/${r._id}`}>View</Link>
                  : s === 'rejected' ? <Link className="font-semibold underline" to="/notes/upload">Upload a new version</Link> : <span className="text-ink-soft">Waiting for review</span>}</td>
              </tr>);
          })}</tbody>
        </table>
      </div>}
      <MyAiNotesSection />
    </section>
  );
}
