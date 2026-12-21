import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorText } from '../services/api';

export default function Upload() {
  const go = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/courses', { params: { limit: 100 } }).then((r) => setCourses(r.data.data)).catch((e) => setError(errorText(e))); }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    for (const [k, v] of [...f]) if (v === '') f.delete(k);
    setBusy(true); setError('');
    try { await api.post('/resources', f); go('/my-notes'); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto w-[min(32rem,100%)] space-y-4">
      <h1>Upload a note</h1>
      <p className="text-ink-soft">PDF only, up to 20 MB. An admin reviews every note before it appears in the library.</p>
      {error && <p role="alert" className="error">{error}</p>}
      <label className="block font-semibold">PDF file<input className="input" name="file" type="file" accept="application/pdf" required /></label>
      <label className="block font-semibold">Title<input className="input" name="title" required /></label>
      <label className="block font-semibold">Course
        <select className="input" name="course_id" required><option value="">Choose a course</option>
          {courses.map((c) => <option key={c._id} value={c._id}>{c.course_code} {c.course_name}</option>)}</select>
      </label>
      <label className="block font-semibold">Section (optional)<input className="input" name="section" /></label>
      <label className="block font-semibold">Description (optional)<textarea className="input" name="description" rows={3} /></label>
      <button className="btn w-full" disabled={busy}>{busy ? 'Uploading…' : 'Submit for review'}</button>
    </form>
  );
}
