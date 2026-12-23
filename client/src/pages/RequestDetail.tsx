import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Chip, Icon, idOf, Initials, nameOf, StarPicker, StatusChip } from '../components/ui';

export default function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [req, setReq] = useState<any>(null);
  const [vols, setVols] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [mode, setMode] = useState('online');
  const [rating, setRating] = useState(5);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const isLearner = !!req && idOf(req.learner_id) === user?.id;
  const load = useCallback(async () => {
    try {
      const r = (await api.get(`/skill-requests/${id}`)).data.data;
      setReq(r);
      if (idOf(r.learner_id) === user?.id) setVols((await api.get(`/skill-requests/${id}/volunteers`)).data.data);
      if (r.status !== 'open') setSessions((await api.get('/sessions', { params: { limit: 50 } })).data.data.filter((x: any) => idOf(x.request_id) === id));
    } catch (e) { setError(errorText(e)); }
  }, [id, user?.id]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<any>, ok?: string) => {
    setError(''); setInfo('');
    try { const r = await fn(); setInfo(ok ?? r?.data?.data?.message ?? ''); await load(); return true; } catch (e) { setError(errorText(e)); return false; }
  };
  const schedule = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    act(() => api.post('/sessions', { request_id: id, session_mode: mode, scheduled_at: new Date(String(f.get('when'))).toISOString(), meeting_link: String(f.get('link')) }), 'Session scheduled.');
  };
  const review = async (e: FormEvent<HTMLFormElement>, sid: string) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get('text') || '') || undefined;
    if (await act(() => api.post(`/sessions/${sid}/review`, { rating, review_text: text }), 'Thanks for your review.')) setReviewed([...reviewed, sid]);
  };

  if (!req) return error ? <p role="alert" className="error">{error}</p> : <p>Loading…</p>;
  const hasActive = sessions.some((s) => s.status === 'scheduled');
  const canVolunteer = req.status === 'open' && !isLearner;
  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <Link to="/skills" className="inline-flex items-center gap-1 font-semibold"><Icon name="arrow_back" /> Back to skill exchange</Link>
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2"><Chip>Public</Chip><StatusChip status={req.status} /></div>
        <h1>{nameOf(req.skill_id, 'Skill request')}</h1>
        <p className="text-base">{req.topic_description}</p>
        <p className="text-ink-soft">Posted by {nameOf(req.learner_id)}{isLearner && ` (you) · ${vols.length} volunteer${vols.length === 1 ? '' : 's'}`}</p>
        {canVolunteer && <div className="flex gap-2">
          <button className="btn" onClick={() => act(() => api.post(`/skill-requests/${id}/volunteer`), 'You volunteered. The learner has been notified.')}>Volunteer to teach</button>
          <button className="btn-outline" onClick={() => act(() => api.delete(`/skill-requests/${id}/volunteer`), 'Offer withdrawn.')}>Withdraw offer</button></div>}
        {isLearner && ['open', 'mentor_selected'].includes(req.status) &&
          <button className="btn-outline" onClick={() => window.confirm('Cancel this request?') && act(() => api.post(`/skill-requests/${id}/cancel`))}>Cancel request</button>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}

      {isLearner && req.status === 'open' && <div className="space-y-3">
        <h2 className="text-xl font-semibold">Volunteer mentors ({vols.length})</h2>
        {vols.length === 0 && <p className="card">No one has volunteered yet. You'll be notified when someone does.</p>}
        {vols.map((v) => {
          const who = v.volunteer_id ?? v;
          return (
            <div key={v._id} className="card flex flex-wrap items-center gap-4">
              <Initials name={nameOf(who)} size="h-12 w-12" />
              <div className="min-w-0 flex-1"><h3 className="font-semibold">{nameOf(who)}</h3>
                {who.mentor_rating?.count > 0 ? <p className="flex items-center gap-1 text-ink-soft"><Icon name="star" className="!text-base text-amber-500" />{who.mentor_rating.average} ({who.mentor_rating.count} sessions)</p> : <p className="text-ink-soft">New mentor</p>}
                {who.bio && <p className="line-clamp-2">{who.bio}</p>}</div>
              <Link className="btn-outline no-underline" to={`/users/${idOf(who)}`}>View profile</Link>
              <button className="btn" onClick={() => act(() => api.post(`/skill-requests/${id}/select-mentor`, { volunteer_id: idOf(who) }), 'Mentor selected. You can chat now.')}>Select mentor</button>
            </div>);
        })}
      </div>}

      {req.status !== 'open' && req.status !== 'cancelled' && <div className="space-y-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Session</h2>
          <Link className="btn-outline no-underline" to="/chat"><Icon name="chat" /> Open chat</Link></div>
        {req.status === 'mentor_selected' && !hasActive && <form onSubmit={schedule} className="card space-y-4">
          <p className="font-semibold">Mentor selected. Agree a time in chat, then schedule the session.</p>
          <div role="group" aria-label="Session mode" className="grid grid-cols-2 gap-1.5 rounded-btn border border-blush-border bg-blush-page p-1">
            {([['online', 'videocam', 'Online'], ['in_person', 'location_on', 'In person']] as const).map(([m, ic, l]) => (
              <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md border font-semibold ${mode === m ? 'border-blush-border bg-white text-bridge-deep' : 'border-transparent text-ink-soft'}`}><Icon name={ic} />{l}</button>))}</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block font-semibold">Date and time<input name="when" type="datetime-local" className="input" required /></label>
            <label className="block font-semibold">{mode === 'online' ? 'Meeting link (paste one)' : 'Campus meeting spot'}<input name="link" className="input" required /></label></div>
          {mode === 'in_person' && <p className="flex items-start gap-2 rounded-card bg-amber-50 p-3"><Icon name="shield" />Meet in a public campus place and tell a friend where you'll be.</p>}
          <button className="btn">Schedule session</button></form>}
        {sessions.map((s) => {
          const link = String(s.meeting_link ?? '');
          return (
            <div key={s._id} className="space-y-4">
              <div className="card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><StatusChip status={s.status} />
                  {s.status === 'scheduled' && <div className="flex gap-2">
                    <button className="btn" onClick={() => act(() => api.post(`/sessions/${s._id}/complete`), 'Session marked complete.')}><Icon name="check_circle" /> Mark as completed</button>
                    <button className="btn-outline" onClick={() => window.confirm('Cancel this session?') && act(() => api.post(`/sessions/${s._id}/cancel`))}>Cancel</button></div>}</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex items-center gap-3"><Initials name={nameOf(s.mentor_id, 'Mentor')} /><div><p className="text-xs uppercase tracking-wider text-ink-soft">Mentor</p><p className="font-semibold">{nameOf(s.mentor_id, 'Mentor')}</p></div></div>
                  <div className="flex items-center gap-3"><Initials name={nameOf(s.learner_id, 'Learner')} /><div><p className="text-xs uppercase tracking-wider text-ink-soft">Learner</p><p className="font-semibold">{nameOf(s.learner_id, 'Learner')}</p></div></div></div>
                <div className="space-y-2 rounded-card bg-blush-page p-4">
                  <p className="flex items-center gap-2 font-semibold"><Icon name="calendar_today" />{new Date(s.scheduled_at).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}</p>
                  <p className="flex items-center gap-2"><Icon name={s.session_mode === 'online' ? 'videocam' : 'location_on'} />{s.session_mode === 'online' ? 'Online' : 'In person'} · {link}</p>
                  {/^https?:\/\//.test(link) && <a className="btn inline-block no-underline !text-white" href={link} target="_blank" rel="noopener noreferrer">Join meeting</a>}
                  {s.session_mode === 'in_person' && <p className="flex items-start gap-2"><Icon name="shield" />Meet in a public campus place and tell a friend.</p>}</div>
              </div>
              {s.status === 'completed' && (isLearner && !reviewed.includes(s._id)
                ? <form onSubmit={(e) => review(e, s._id)} className="card space-y-4">
                    <div className="flex items-center gap-3"><Icon name="celebration" className="!text-3xl text-bridge-deep" /><div><h3 className="text-lg font-semibold">Session completed with {nameOf(s.mentor_id, 'your mentor')}</h3><p className="text-ink-soft">Rate your session to help other students choose mentors.</p></div></div>
                    <StarPicker value={rating} onChange={setRating} />
                    <label className="block font-semibold">Feedback <span className="font-normal text-ink-soft">(optional)</span><textarea name="text" className="input" rows={3} /></label>
                    <button className="btn">Submit review</button></form>
                : <p className="card flex items-center gap-2"><Icon name="check_circle" className="text-emerald-700" />{isLearner ? 'Review submitted. Thank you.' : 'Session completed. The learner can leave a review.'}</p>)}
            </div>);
        })}
      </div>}
    </section>
  );
}
