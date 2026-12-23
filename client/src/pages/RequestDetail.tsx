import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { idOf, nameOf, StatusChip } from '../components/ui';

export default function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [req, setReq] = useState<any>(null);
  const [vols, setVols] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [mode, setMode] = useState('online');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const isLearner = !!req && idOf(req.learner_id) === user?.id;
  const load = useCallback(async () => {
    try {
      const r = (await api.get(`/skill-requests/${id}`)).data.data;
      setReq(r);
      if (idOf(r.learner_id) === user?.id) setVols((await api.get(`/skill-requests/${id}/volunteers`)).data.data);
      if (r.status !== 'open') {
        const s = (await api.get('/sessions', { params: { limit: 50 } })).data.data;
        setSessions(s.filter((x: any) => idOf(x.request_id) === id));
      }
    } catch (e) { setError(errorText(e)); }
  }, [id, user?.id]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<any>, ok?: string) => {
    setError(''); setInfo('');
    try { const r = await fn(); setInfo(ok ?? r?.data?.data?.message ?? ''); await load(); } catch (e) { setError(errorText(e)); }
  };
  const schedule = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    act(() => api.post('/sessions', {
      request_id: id, session_mode: mode,
      scheduled_at: new Date(String(f.get('when'))).toISOString(), meeting_link: String(f.get('link')),
    }), 'Session scheduled.');
  };
  const review = (e: FormEvent<HTMLFormElement>, sid: string) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    act(() => api.post(`/sessions/${sid}/review`, { rating: +String(f.get('rating')), review_text: String(f.get('text') || '') || undefined }), 'Review submitted.');
  };

  if (!req) return error ? <p role="alert" className="error">{error}</p> : <p>Loading…</p>;
  const hasActive = sessions.some((s) => s.status === 'scheduled');
  return (
    <section className="space-y-4">
      <div className="card space-y-2">
        <div className="flex items-center justify-between"><h1>{nameOf(req.skill_id, 'Skill request')}</h1><StatusChip status={req.status} /></div>
        <p>{req.topic_description}</p>
        {req.learner_id && <p className="text-ink-soft">Asked by {nameOf(req.learner_id)}</p>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}

      {req.status === 'open' && !isLearner && <div className="flex gap-2">
        <button className="btn" onClick={() => act(() => api.post(`/skill-requests/${id}/volunteer`))}>I can help</button>
        <button className="btn-outline" onClick={() => act(() => api.delete(`/skill-requests/${id}/volunteer`))}>Withdraw offer</button></div>}

      {isLearner && req.status === 'open' && <div className="space-y-2">
        <h2 className="text-lg font-semibold">Volunteers ({vols.length})</h2>
        {vols.length === 0 && <p className="card">No one has volunteered yet.</p>}
        {vols.map((v) => {
          const who = v.volunteer_id ?? v;
          return (
            <div key={v._id} className="card flex items-center justify-between gap-3">
              <div><Link className="font-bold text-bridge-deep underline" to={`/users/${idOf(who)}`}>{nameOf(who)}</Link>{who.bio && <p className="text-ink-soft">{who.bio}</p>}
                {who.mentor_rating?.count > 0 && <p>Rating {who.mentor_rating.average} ({who.mentor_rating.count})</p>}</div>
              <button className="btn" onClick={() => act(() => api.post(`/skill-requests/${id}/select-mentor`, { volunteer_id: idOf(who) }), 'Mentor selected.')}>Select</button>
            </div>
          );
        })}
      </div>}
      {isLearner && ['open', 'mentor_selected'].includes(req.status) &&
        <button className="btn-outline" onClick={() => window.confirm('Cancel this request?') && act(() => api.post(`/skill-requests/${id}/cancel`))}>Cancel request</button>}

      {req.status !== 'open' && req.status !== 'cancelled' && <>
        <h2 className="text-lg font-semibold">Sessions</h2>
        {req.status === 'mentor_selected' && !hasActive && <form onSubmit={schedule} className="card space-y-3">
          <label className="block font-semibold">Mode
            <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}><option value="online">Online</option><option value="in_person">In person</option></select></label>
          <label className="block font-semibold">Date and time<input name="when" type="datetime-local" className="input" required /></label>
          <label className="block font-semibold">{mode === 'online' ? 'Meeting link' : 'Location'}<input name="link" className="input" required /></label>
          {mode === 'in_person' && <p className="rounded-card bg-amber-50 p-3">Safety tip: meet in a public place on campus and tell a friend where you are.</p>}
          <button className="btn">Schedule session</button>
        </form>}
        {sessions.map((s) => (
          <div key={s._id} className="card space-y-2">
            <div className="flex items-center justify-between"><b>{new Date(s.scheduled_at).toLocaleString()} · {s.session_mode === 'online' ? 'Online' : 'In person'}</b><StatusChip status={s.status} /></div>
            <p>{s.meeting_link}</p>
            {s.status === 'scheduled' && <div className="flex gap-2">
              <button className="btn" onClick={() => act(() => api.post(`/sessions/${s._id}/complete`), 'Session marked complete.')}>Mark complete</button>
              <button className="btn-outline" onClick={() => window.confirm('Cancel this session?') && act(() => api.post(`/sessions/${s._id}/cancel`))}>Cancel</button></div>}
            {s.status === 'completed' && isLearner && <form onSubmit={(e) => review(e, s._id)} className="space-y-2">
              <label className="block font-semibold">Rate your mentor
                <select name="rating" className="input w-28">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>
              <textarea name="text" className="input" rows={2} placeholder="Review (optional)" aria-label="Review" />
              <button className="btn">Submit review</button></form>}
          </div>
        ))}
      </>}
    </section>
  );
}
