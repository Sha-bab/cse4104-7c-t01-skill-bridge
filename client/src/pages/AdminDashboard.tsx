import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';

// Dashboard fields are not documented, so show every count the server sends.
const flat = (o: any, prefix = ''): [string, number][] =>
  Object.entries(o ?? {}).flatMap(([k, v]) =>
    typeof v === 'number' ? [[prefix + k, v] as [string, number]] : v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${prefix}${k} `) : []);

export default function AdminDashboard() {
  const [counts, setCounts] = useState<[string, number][] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/dashboard').then((r) => setCounts(flat(r.data.data))).catch((e) => setError(errorText(e))); }, []);
  return (
    <section className="space-y-4">
      <h1>Admin dashboard</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {counts?.map(([k, v]) => (
          <div key={k} className="card"><p className="text-3xl font-bold">{v}</p><p className="capitalize text-ink-soft">{k.replace(/_/g, ' ')}</p></div>
        ))}
      </div>
      <p className="flex gap-3"><Link className="btn" to="/admin/verifications">Review ID checks</Link><Link className="btn-outline" to="/admin/notes">Review notes</Link></p>
    </section>
  );
}
