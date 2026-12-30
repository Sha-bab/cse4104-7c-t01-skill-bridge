import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';
import { Icon, idOf, PageHeader, StatusChip } from '../components/ui';
import AdminTabs from '../components/AdminTabs';

export default function Verifications() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const load = useCallback(() => {
    api.get('/admin/users', { params: { verification_status: 'pending', limit: 100 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);
  const decide = async (u: any, action: 'approve' | 'reject') => {
    let reason: string | undefined;
    if (action === 'reject') { reason = window.prompt(`Reason for rejecting ${u.name}? They will see it.`)?.trim(); if (!reason) return; }
    setError(''); setInfo('');
    try { await api.post(`/admin/verifications/${idOf(u)}/${action}`, reason ? { reason } : undefined); setInfo(`${u.name} ${action === 'approve' ? 'approved' : 'rejected'}.`); load(); }
    catch (e) { setError(errorText(e)); }
  };
  return (
    <section className="space-y-4">
      <PageHeader title="User verification" sub="Verify pending institutional IDs and manage account statuses across the university." />
      <AdminTabs />
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}
      {rows?.length === 0 && <p className="card">No accounts are waiting for approval.</p>}
      {!!rows?.length && <div className="card overflow-x-auto !p-0"><table className="w-full text-left">
        <thead className="text-xs uppercase tracking-wider text-ink-soft"><tr>{['Name', 'Institutional ID', 'Role', 'Registered', 'Status', 'Actions'].map((h) => <th key={h} scope="col" className="px-5 py-3.5">{h}</th>)}</tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={idOf(u)} className="border-t border-blush-border hover:bg-blush-page">
            <td className="px-5 py-4"><b>{u.name}</b><br /><span className="text-ink-soft">{u.email}</span></td>
            <td className="px-5 py-4 tabular-nums">{u.institutional_id ?? '—'}</td>
            <td className="px-5 py-4 capitalize">{u.role}</td>
            <td className="px-5 py-4 text-ink-soft">{u.created_at && new Date(u.created_at).toLocaleDateString()}</td>
            <td className="px-5 py-4"><StatusChip status="pending" /></td>
            <td className="space-x-2 px-5 py-4 whitespace-nowrap">
              <button className="btn" onClick={() => decide(u, 'approve')}><Icon name="check" /> Approve</button>
              <button className="btn-outline" onClick={() => decide(u, 'reject')}><Icon name="close" /> Reject</button></td>
          </tr>))}</tbody></table></div>}
    </section>
  );
}
