import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Icon, PageHeader } from '../components/ui';

// Dashboard fields are not documented, so show every count the server sends.
const flat = (o: any, prefix = ''): [string, number][] =>
  Object.entries(o ?? {}).flatMap(([k, v]) =>
    typeof v === 'number' ? [[prefix + k, v] as [string, number]] : v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${prefix}${k} `) : []);
const icon = (k: string) => (/note|resource/.test(k) ? 'rate_review' : /verif/.test(k) ? 'badge' : /user|student|faculty/.test(k) ? 'group' : 'bar_chart');

export default function AdminDashboard() {
  const [counts, setCounts] = useState<[string, number][] | null>(null);
  const [pending, setPending] = useState<any[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/admin/dashboard').then((r) => setCounts(flat(r.data.data))).catch((e) => setError(errorText(e)));
    api.get('/admin/resources/pending', { params: { limit: 5 } }).then((r) => setPending(r.data.data)).catch(() => {});
  }, []);
  return (
    <section className="space-y-6">
      <PageHeader title="Admin dashboard" sub="Moderation overview for campus notes, ID verifications, and platform activity.">
        <Link className="btn no-underline !text-white" to="/admin/notes"><Icon name="rate_review" /> Open review queue</Link></PageHeader>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {counts?.map(([k, v]) => (
          <div key={k} className="card flex items-start gap-3"><span className="rounded-btn bg-bridge-mist p-2.5 text-bridge-deep"><Icon name={icon(k)} /></span>
            <div><p className="text-3xl font-bold">{v}</p><p className="capitalize text-ink-soft">{k.replace(/_/g, ' ')}</p></div></div>))}
      </div>
      <div className="card space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Pending notes</h2><Link className="font-semibold underline" to="/admin/notes">View all →</Link></div>
        {pending.length === 0 && <p className="text-ink-soft">Nothing is waiting for review.</p>}
        {pending.map((n) => (
          <Link key={n._id} to="/admin/notes" className="flex items-center justify-between border-t border-blush-border pt-3 no-underline">
            <span className="font-semibold !text-ink">{n.title}</span><span className="text-ink-soft">{n.created_at && new Date(n.created_at).toLocaleDateString()}</span></Link>))}
      </div>
      <Link className="btn-outline inline-block no-underline" to="/admin/verifications">Review ID checks</Link>
    </section>
  );
}
