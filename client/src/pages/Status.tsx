import { useEffect, useState } from 'react';
import { api, errorText, User } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Icon, PageHeader } from '../components/ui';

export default function Status() {
  const { user } = useAuth();
  const [me, setMe] = useState<User | null>(user);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/users/me').then((r) => setMe(r.data.data.user)).catch((e) => setError(errorText(e))); }, []);
  const s = me?.verification_status ?? 'pending';
  const steps = [
    { icon: 'check_circle', tone: 'text-emerald-700', t: '1. University email verified', tag: 'Completed', d: `${me?.email ?? 'Your email'} was confirmed with a 6-digit code.` },
    { icon: s === 'rejected' ? 'cancel' : s === 'verified' ? 'check_circle' : 'schedule', tone: s === 'rejected' ? 'text-danger' : s === 'verified' ? 'text-emerald-700' : 'text-amber-700',
      t: '2. Institutional ID verification', tag: s === 'rejected' ? 'Rejected' : s === 'verified' ? 'Completed' : 'Pending',
      d: s === 'rejected' ? `An admin could not confirm your ID. ${me?.verification_reject_reason ?? ''}` : s === 'verified' ? 'An admin confirmed your ID.' : 'An admin is checking your ID. This is usually quick.' },
    { icon: s === 'verified' ? 'verified_user' : 'hourglass_empty', tone: 'text-ink-soft', t: '3. Full campus access', tag: s === 'verified' ? 'Ready' : 'Up next', d: 'Upload notes, ask AI, and book peer skill sessions.' },
  ];
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <PageHeader title={`Hello, ${me?.name ?? ''}`} sub={s === 'rejected' ? 'Your ID check needs attention.' : 'Your account is almost ready.'} />
      {error && <p role="alert" className="error">{error}</p>}
      <ol className="space-y-3">{steps.map((x) => (
        <li key={x.t} className="card flex items-start gap-4"><Icon name={x.icon} className={`!text-3xl ${x.tone}`} />
          <div className="flex-1"><div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{x.t}</h2><span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{x.tag}</span></div>
            <p className="text-ink-soft">{x.d}</p></div></li>))}</ol>
      <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => window.location.reload()}>Check again</button>
        {s === 'rejected' && <p className="self-center text-ink-soft">Contact your department office if you think this is a mistake.</p>}</div>
    </section>
  );
}
