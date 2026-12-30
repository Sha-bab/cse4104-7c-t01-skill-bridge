import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, errorText, openPdf } from '../services/api';
import { Chip, courseOf, Icon, nameOf, PageHeader, StatusChip } from '../components/ui';

export default function NoteApprovals() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const load = useCallback(() => {
    api.get('/admin/resources/pending', { params: { limit: 50 } }).then((r) => { setRows(r.data.data); setSel((c) => (r.data.data.some((x: any) => x._id === c) ? c : r.data.data[0]?._id ?? null)); })
      .catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);
  const n = rows?.find((r) => r._id === sel);
  const done = async (fn: () => Promise<unknown>, msg: string) => { setError(''); setInfo(''); try { await fn(); setInfo(msg); setRejecting(false); load(); } catch (e) { setError(errorText(e)); } };
  const reject = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const reason = String(new FormData(e.currentTarget).get('reason')).trim();
    if (reason) done(() => api.post(`/admin/resources/${sel}/reject`, { reason }), 'Note rejected. The uploader has been notified.');
  };
  const c = n && typeof n.course_id === 'object' ? n.course_id : null;
  return (
    <section className="space-y-4">
      <PageHeader title="Note approval review" sub="Inspect the file and details before approving, or reject with a required reason." />
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}
      {rows?.length === 0 && <p className="card">No notes are waiting for review.</p>}
      {!!rows?.length && <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="card space-y-2 !p-4 lg:col-span-4">
          <h2 className="px-1 font-semibold">Queue ({rows.length})</h2>
          {rows.map((r) => (
            <button key={r._id} onClick={() => { setSel(r._id); setRejecting(false); }} aria-current={sel === r._id}
              className={`block w-full rounded-card border p-3 text-left ${sel === r._id ? 'border-bridge bg-bridge-mist' : 'border-blush-border hover:bg-blush-page'}`}>
              <span className="flex items-center justify-between"><Chip>{courseOf(r).split(' ')[0] || 'Note'}</Chip><StatusChip status="pending" /></span>
              <span className="mt-1 block font-semibold">{r.title}</span>
              <span className="text-ink-soft">{nameOf(r.uploader_id, 'Uploader')}{r.created_at && ` · ${new Date(r.created_at).toLocaleDateString()}`}</span></button>))}
        </div>
        {n && <div className="card space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-ink-soft">{courseOf(n)}</p><h2 className="text-xl font-semibold">{n.title}</h2></div>
            <div className="flex gap-2"><button className="btn-outline" onClick={() => openPdf(`/admin/resources/${n._id}/file`, n.title, false).catch((e) => setError(errorText(e)))}><Icon name="visibility" /> Preview PDF</button>
              <button className="btn-outline" onClick={() => openPdf(`/admin/resources/${n._id}/file`, n.title).catch((e) => setError(errorText(e)))}><Icon name="download" /> Download</button></div></div>
          <dl className="grid gap-4 rounded-card bg-blush-page p-4 sm:grid-cols-3">
            {([['Teacher & term', [nameOf(n.faculty_id, ''), c?.semester && `Semester ${c.semester}`].filter(Boolean).join(' · ') || '—'], ['Uploader', nameOf(n.uploader_id, '—')],
              ['File', [n.original_name, n.file_size && `${(n.file_size / 1048576).toFixed(1)} MB`].filter(Boolean).join(' · ') || 'PDF']] as const).map(([k, v]) => (
              <div key={k}><dt className="text-xs uppercase tracking-wider text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>))}</dl>
          {n.description && <p>{n.description}</p>}
          {rejecting
            ? <form onSubmit={reject} className="space-y-3 border-t border-blush-border pt-4">
                <label className="block font-semibold">Reason for rejection (the uploader will see this)<textarea name="reason" className="input" rows={3} required autoFocus /></label>
                <div className="flex gap-2"><button className="btn !bg-danger hover:!bg-red-900">Reject note</button><button type="button" className="btn-outline" onClick={() => setRejecting(false)}>Cancel</button></div></form>
            : <div className="flex gap-2 border-t border-blush-border pt-4">
                <button className="btn" onClick={() => done(() => api.post(`/admin/resources/${n._id}/approve`), 'Note approved. It is now in the library and being indexed for AI.')}><Icon name="check" /> Approve</button>
                <button className="btn-outline" onClick={() => setRejecting(true)}><Icon name="close" /> Reject</button></div>}
        </div>}
      </div>}
    </section>
  );
}
