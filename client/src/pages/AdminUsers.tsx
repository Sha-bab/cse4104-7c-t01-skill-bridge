import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';
import { StatusChip, idOf, PageHeader } from '../components/ui';
import AdminTabs from '../components/AdminTabs';

export default function AdminUsers() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const load = useCallback(() => {
    api.get('/admin/users', { params: { q: q || undefined, role: role || undefined, account_status: status || undefined, limit: 50 } })
      .then((r) => { setRows(r.data.data); setError(''); }).catch((e) => setError(errorText(e)));
  }, [q, role, status]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const change = async (u: any, account_status: 'active' | 'suspended' | 'blocked') => {
    let reason: string | undefined;
    if (account_status !== 'active') {
      reason = window.prompt(`Reason for ${account_status === 'blocked' ? 'blocking' : 'suspending'} ${u.name}? The user will see it at login.`)?.trim();
      if (!reason) return;
    } else if (!window.confirm(`Reinstate ${u.name}?`)) return;
    setError(''); setInfo('');
    try { await api.patch(`/admin/users/${idOf(u)}/status`, { account_status, reason }); setInfo(`${u.name} is now ${account_status}.`); load(); }
    catch (e) { setError(errorText(e)); }
  };

  return (
    <section className="space-y-3">
      <PageHeader title="User verification" sub="Verify pending institutional IDs and manage account statuses across the university." />
      <AdminTabs />
      <div className="flex flex-wrap gap-3">
        <input className="input !mt-0 w-64" aria-label="Search users" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !mt-0 w-40" aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option><option value="student">Student</option><option value="faculty">Faculty</option></select>
        <select className="input !mt-0 w-44" aria-label="Account status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="blocked">Blocked</option></select>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}
      {rows?.length === 0 && <p className="card">No users match.</p>}
      <div className="card overflow-x-auto !p-0">
        <table className="w-full text-left">
          <thead className="text-xs uppercase tracking-wider text-ink-soft"><tr>
            {['Name', 'Role', 'ID check', 'Account', 'Actions'].map((h) => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>{rows?.map((u) => (
            <tr key={idOf(u)} className="border-t border-blush-border hover:bg-blush-page">
              <td className="px-4 py-3"><b>{u.name}</b><br /><span className="text-ink-soft">{u.email}</span></td>
              <td className="px-4 py-3 capitalize">{u.role}</td>
              <td className="px-4 py-3"><StatusChip status={u.verification_status} /></td>
              <td className="px-4 py-3"><StatusChip status={u.account_status} /></td>
              <td className="space-x-2 px-4 py-3">
                {u.account_status === 'active' && <><button className="btn-outline" onClick={() => change(u, 'suspended')}>Suspend</button>
                  <button className="btn-outline" onClick={() => change(u, 'blocked')}>Block</button></>}
                {u.account_status === 'suspended' && <button className="btn-outline" onClick={() => change(u, 'blocked')}>Block</button>}
                {['suspended', 'blocked'].includes(u.account_status) && <button className="btn" onClick={() => change(u, 'active')}>Reinstate</button>}
              </td>
            </tr>))}</tbody>
        </table>
      </div>
    </section>
  );
}
