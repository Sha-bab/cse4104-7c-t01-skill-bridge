import { FormEvent, useEffect, useState } from 'react';
import { api, errorText, setToken } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import { Chip, Icon, PageHeader } from '../components/ui';

type Row = { skill_id: string; skill_type: string; proficiency_level: string };

export default function Profile() {
  const { user } = useAuth();
  const [me, setMe] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [ver, setVer] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [edit, setEdit] = useState(false);
  const student = user?.role === 'student';

  useEffect(() => {
    api.get('/users/me').then((r) => setMe(r.data.data)).catch((e) => setError(errorText(e)));
    if (student) {
      api.get('/skills').then((r) => setSkills(r.data.data)).catch(() => {});
      api.get('/users/me/skills').then((r) => setRows(r.data.data)).catch(() => {});
    }
  }, [student]);

  const run = async (fn: () => Promise<string | void>) => {
    setError(''); setInfo('');
    try { const m = await fn(); if (m) setInfo(m); } catch (e) { setError(errorText(e)); }
  };
  const save = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget);
    run(async () => { setMe((await api.patch('/users/me', Object.fromEntries(f))).data.data); return 'Profile saved.'; }); };
  const avatar = (file?: File) => file && run(async () => {
    const f = new FormData(); f.append('file', file);
    await api.put('/users/me/avatar', f); setVer(String(Date.now()));
    setMe((await api.get('/users/me')).data.data); return 'Photo updated.'; });
  const saveSkills = () => run(async () => { await api.put('/users/me/skills', { skills: rows.filter((r) => r.skill_id) }); return 'Skills saved.'; });
  const password = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    run(async () => { const d = (await api.post('/auth/change-password', { current_password: f.get('current'), new_password: f.get('next') })).data.data;
      setToken(d.access_token); form.reset(); return 'Password changed.'; }); };

  const p = me?.profile ?? {};
  const setRow = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <section className="space-y-4">
      <PageHeader title="My profile" sub="This is how other students see you. Your email and ID stay private.">
        <button className="btn" aria-pressed={edit} onClick={() => setEdit(!edit)}><Icon name="edit" /> {edit ? 'Done editing' : 'Edit profile'}</button></PageHeader>
      {error && <p role="alert" className="error">{error}</p>}
      {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}
      {me && <div className="card space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar userId={user?.id} name={me.user.name} has={!!p.profile_picture} version={ver} />
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-semibold">{me.user.name}</h2>
            <Chip>{me.user.verification_status === 'verified' ? '✓ Verified' : me.user.verification_status}</Chip></div>
            <p className="capitalize text-ink-soft">{me.user.role}{p.department_id?.department_name && ` · ${p.department_id.department_name}`}{p.semester && ` · Semester ${p.semester}`}</p></div></div>
        {(p.bio || p.expertise) && <div><h3 className="font-semibold">About</h3><p>{p.bio ?? p.expertise}</p></div>}
        {student && <div className="grid gap-4 sm:grid-cols-2">
          {(['offered', 'wanted'] as const).map((t) => (
            <div key={t}><h3 className="mb-2 flex items-center gap-1 font-semibold"><Icon name={t === 'offered' ? 'volunteer_activism' : 'school'} />{t === 'offered' ? 'Skills offered' : 'Skills wanted'}</h3>
              <ul className="flex flex-wrap gap-2">{rows.filter((r) => r.skill_type === t && r.skill_id).map((r) => <li key={r.skill_id}><Chip tone={t === 'offered' ? 'bridge' : 'rose'}>{skills.find((x) => x._id === r.skill_id)?.skill_name ?? 'Skill'}</Chip></li>)}
                {!rows.some((r) => r.skill_type === t && r.skill_id) && <li className="text-ink-soft">None yet.</li>}</ul></div>))}</div>}
      </div>}
      {edit && <>
      {me && <form onSubmit={save} className="card space-y-3">
        <div className="flex items-center gap-4">
          <Avatar userId={user?.id} name={me.user.name} has={!!p.profile_picture} version={ver} />
          <label className="btn-outline cursor-pointer">Change photo
            <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={(e) => avatar(e.target.files?.[0])} /></label>
          <p className="text-ink-soft">{p.department_id?.department_name} · {me.user.role}</p>
        </div>
        <label className="block font-semibold">Name<input name="name" className="input" defaultValue={me.user.name} required /></label>
        {student ? <>
          <label className="block font-semibold">About you<textarea name="bio" className="input" rows={3} defaultValue={p.bio} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="font-semibold">Semester<input name="semester" className="input" defaultValue={p.semester} /></label>
            <label className="font-semibold">Section<input name="section" className="input" defaultValue={p.section} /></label></div>
        </> : <>
          <label className="block font-semibold">Expertise<input name="expertise" className="input" defaultValue={p.expertise} /></label>
          <label className="block font-semibold">Achievements<textarea name="achievements" className="input" rows={3} defaultValue={p.achievements} /></label>
        </>}
        <button className="btn">Save profile</button>
      </form>}

      {student && <div className="card space-y-3">
        <h2 className="text-lg font-semibold">My skills</h2>
        {rows.map((r, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <select aria-label="Skill" className="input !mt-0 w-48" value={r.skill_id} onChange={(e) => setRow(i, { skill_id: e.target.value })}>
              <option value="">Choose a skill</option>{skills.map((s) => <option key={s._id} value={s._id}>{s.skill_name}</option>)}</select>
            <select aria-label="Offered or wanted" className="input !mt-0 w-36" value={r.skill_type} onChange={(e) => setRow(i, { skill_type: e.target.value })}>
              <option value="offered">I can teach</option><option value="wanted">I want to learn</option></select>
            <select aria-label="Level" className="input !mt-0 w-40" value={r.proficiency_level} onChange={(e) => setRow(i, { proficiency_level: e.target.value })}>
              {['beginner', 'intermediate', 'advanced'].map((l) => <option key={l}>{l}</option>)}</select>
            <button className="btn-outline" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</button>
          </div>))}
        <div className="flex gap-2">
          <button className="btn-outline" onClick={() => setRows([...rows, { skill_id: '', skill_type: 'offered', proficiency_level: 'beginner' }])}>Add skill</button>
          <button className="btn" onClick={saveSkills}>Save skills</button></div>
      </div>}

      </>}
      <form onSubmit={password} className="card space-y-3">
        <h2 className="text-lg font-semibold">Account security</h2>
        <label className="block font-semibold">Current password<input name="current" type="password" className="input" required autoComplete="current-password" /></label>
        <label className="block font-semibold">New password (8 or more characters)<input name="next" type="password" minLength={8} maxLength={72} className="input" required autoComplete="new-password" /></label>
        <button className="btn">Change password</button>
      </form>
    </section>
  );
}
