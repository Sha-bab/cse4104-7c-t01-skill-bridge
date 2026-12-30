import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Icon, PageHeader } from '../components/ui';

export default function CreateRequest() {
  const go = useNavigate();
  const [skills, setSkills] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/skills').then((r) => setSkills(r.data.data)).catch(() => {}); }, []);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try {
      let skill_id = String(f.get('skill_id'));
      const added = String(f.get('new_skill') ?? '').trim();
      if (added) skill_id = (await api.post('/skills', { skill_name: added })).data.data._id;
      if (!skill_id) { setError('Choose a skill or add a new one.'); return; }
      const r = await api.post('/skill-requests', { skill_id, topic_description: String(f.get('topic_description')) });
      go(`/skills/${r.data.data._id}`);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <Link to="/skills" className="inline-flex items-center gap-1 font-semibold"><Icon name="arrow_back" /> Back to skill exchange</Link>
      <PageHeader title="Request a skill" sub="Post publicly and let qualified peers volunteer to teach you." />
      {error && <p role="alert" className="error">{error}</p>}
      <form onSubmit={submit} className="card space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block font-semibold">Topic
            <select name="skill_id" className="input"><option value="">Choose a skill</option>{skills.map((s) => <option key={s._id} value={s._id}>{s.skill_name}</option>)}</select></label>
          <label className="block font-semibold">Or add a new skill<input name="new_skill" className="input" placeholder="e.g. Dynamic programming" /></label>
        </div>
        <label className="block font-semibold">Description
          <textarea name="topic_description" className="input" rows={5} required minLength={10} placeholder="What do you want to learn, and by when? For example: a 45-minute walkthrough before the midterm." /></label>
        <div className="flex items-start gap-3 rounded-card border-2 border-bridge bg-bridge-mist p-4">
          <Icon name="public" className="text-bridge-deep" /><div><p className="font-semibold">Public request</p><p className="text-ink-soft">Everyone on campus can see it and volunteer. You choose who teaches you.</p></div></div>
        <div className="flex justify-end gap-3"><Link className="btn-outline no-underline" to="/skills">Cancel</Link><button className="btn" disabled={busy}>{busy ? 'Posting…' : 'Submit request'}</button></div>
      </form>
    </section>
  );
}
