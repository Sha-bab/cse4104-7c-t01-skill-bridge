import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Chip, Icon, idOf, Initials, nameOf, PageHeader, StatusChip } from '../components/ui';

const tabs = [['', 'Open requests'], ['/mine', 'My requests'], ['/volunteered', 'Volunteered'], ['sessions', 'Sessions']] as const;

export default function SkillExchange() {
  const [tab, setTab] = useState<string>('');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setRows(null);
    const req = tab === 'sessions' ? api.get('/sessions', { params: { limit: 50 } }) : api.get(`/skill-requests${tab}`, { params: { q: q || undefined, limit: 50 } });
    req.then((r) => { setRows(r.data.data); setError(''); }).catch((e) => setError(errorText(e)));
  }, [tab, q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  return (
    <section className="space-y-6">
      <PageHeader title="Skill exchange" sub="Volunteer to teach a peer, or post a request for 1-on-1 help.">
        <Link className="btn no-underline !text-white" to="/skills/new"><Icon name="add" /> Request a skill</Link></PageHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex flex-wrap gap-2">
          {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={tab === k ? 'btn' : 'btn-outline'}>{label}</button>)}</div>
        {tab !== 'sessions' && <input className="input !mt-0 w-64" aria-label="Search skill requests" placeholder="Search skill requests" value={q} onChange={(e) => setQ(e.target.value)} />}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {rows?.length === 0 && <p className="card">{tab === 'sessions' ? 'No sessions yet.' : 'Nothing here yet.'}</p>}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {rows?.map((r) => tab === 'sessions' ? (
          <Link key={r._id} to={`/skills/${idOf(r.request_id)}`} className="card flex flex-col gap-2 no-underline hover:shadow-md">
            <div className="flex items-center justify-between"><Chip>{r.session_mode === 'online' ? 'Online' : 'In person'}</Chip><StatusChip status={r.status} /></div>
            <h2 className="text-lg font-semibold !text-ink">{new Date(r.scheduled_at).toLocaleString()}</h2>
            <p className="text-ink-soft">{nameOf(r.mentor_id, 'Mentor')} teaching {nameOf(r.learner_id, 'Learner')}</p></Link>
        ) : (
          <div key={r._id} className="card flex flex-col gap-3">
            <div className="flex items-center justify-between"><Chip>Public</Chip><StatusChip status={r.status} /></div>
            <h2 className="text-lg font-semibold">{nameOf(r.skill_id, 'Skill request')}</h2>
            <p className="line-clamp-3 text-ink-soft">{r.topic_description}</p>
            <div className="mt-auto flex items-center justify-between gap-2 border-t border-blush-border pt-3">
              <span className="flex items-center gap-2"><Initials name={nameOf(r.learner_id)} /><span className="font-semibold">{nameOf(r.learner_id)}</span></span>
              <Link className={`${r.status === 'open' && tab === '' ? 'btn' : 'btn-outline'} no-underline ${r.status === 'open' && tab === '' ? '!text-white' : ''}`} to={`/skills/${r._id}`}>
                {r.status === 'open' && tab === '' ? 'Volunteer' : 'View'}</Link></div>
          </div>))}
      </div>
    </section>
  );
}
