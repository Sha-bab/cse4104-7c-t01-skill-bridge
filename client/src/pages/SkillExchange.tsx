import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { nameOf, StatusChip } from '../components/ui';

const tabs = [['', 'Open requests'], ['/mine', 'My requests'], ['/volunteered', 'Volunteered']] as const;

export default function SkillExchange() {
  const [tab, setTab] = useState<string>('');
  const [rows, setRows] = useState<any[] | null>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setRows(null);
    api.get(`/skill-requests${tab}`, { params: { limit: 50 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e)));
  }, [tab]);
  useEffect(load, [load]);
  useEffect(() => { api.get('/skills').then((r) => setSkills(r.data.data)).catch(() => {}); }, []);

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError('');
    try {
      let skill_id = String(f.get('skill_id'));
      const newName = String(f.get('new_skill') ?? '').trim();
      if (newName) skill_id = (await api.post('/skills', { skill_name: newName })).data.data._id;
      await api.post('/skill-requests', { skill_id, topic_description: String(f.get('topic_description')) });
      setShow(false); setTab('/mine'); load();
    } catch (err) { setError(errorText(err)); }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between"><h1>Skill exchange</h1>
        <button className="btn" onClick={() => setShow(!show)}>{show ? 'Close' : 'Request a skill'}</button></div>
      {error && <p role="alert" className="error">{error}</p>}
      {show && <form onSubmit={create} className="card space-y-3">
        <label className="block font-semibold">Skill
          <select name="skill_id" className="input"><option value="">Choose a skill</option>
            {skills.map((s) => <option key={s._id} value={s._id}>{s.skill_name}</option>)}</select></label>
        <label className="block font-semibold">Or add a new skill<input name="new_skill" className="input" /></label>
        <label className="block font-semibold">What do you want to learn?
          <textarea name="topic_description" className="input" rows={3} required minLength={10} /></label>
        <button className="btn">Post request</button>
      </form>}
      <div role="tablist" className="flex gap-2">
        {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={tab === k ? 'btn' : 'btn-outline'}>{label}</button>)}
      </div>
      {rows?.length === 0 && <p className="card">Nothing here yet.</p>}
      {rows?.map((r) => (
        <Link key={r._id} to={`/skills/${r._id}`} className="card flex items-center justify-between gap-3 hover:shadow-md">
          <div><b>{nameOf(r.skill_id, 'Skill')}</b><p className="text-ink-soft">{r.topic_description}</p>
            {r.learner_id && <p className="text-ink-soft">Asked by {nameOf(r.learner_id)}</p>}</div>
          <StatusChip status={r.status} />
        </Link>
      ))}
    </section>
  );
}
