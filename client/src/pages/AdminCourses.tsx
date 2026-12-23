import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';
import { idOf } from '../components/ui';

function Teachers({ course, faculty }: { course: string; faculty: any[] }) {
  const [list, setList] = useState<any[]>([]);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get(`/courses/${course}`).then((r) => setList(r.data.data.teachers ?? [])).catch((e) => setError(errorText(e)));
  }, [course]);
  useEffect(load, [load]);
  const run = async (fn: () => Promise<unknown>) => { setError(''); try { await fn(); setPick(''); load(); } catch (e) { setError(errorText(e)); } };
  return (
    <div className="mt-3 space-y-2 border-t border-blush-border pt-3">
      {error && <p role="alert" className="error">{error}</p>}
      {list.length === 0 && <p className="text-ink-soft">No teachers assigned.</p>}
      {list.map((t) => (
        <div key={t.id} className="flex items-center justify-between"><span>{t.name}</span>
          <button className="btn-outline" onClick={() => run(() => api.delete(`/admin/courses/${course}/teachers/${t.id}`))}>Remove</button></div>
      ))}
      <div className="flex gap-2">
        <select className="input !mt-0" aria-label="Faculty member" value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Choose a verified faculty member</option>
          {faculty.map((f) => <option key={idOf(f)} value={idOf(f)}>{f.name}</option>)}
        </select>
        <button className="btn" disabled={!pick} onClick={() => run(() => api.post(`/admin/courses/${course}/teachers`, { faculty_id: pick }))}>Add teacher</button>
      </div>
    </div>
  );
}

export default function AdminCourses() {
  const [courses, setCourses] = useState<any[] | null>(null);
  const [depts, setDepts] = useState<any[]>([]);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/courses', { params: { limit: 100 } }).then((r) => setCourses(r.data.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(() => {
    load();
    api.get('/departments').then((r) => setDepts(r.data.data)).catch(() => {});
    api.get('/admin/users', { params: { role: 'faculty', verification_status: 'verified', limit: 100 } }).then((r) => setFaculty(r.data.data)).catch(() => {});
  }, [load]);

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''));
    setError('');
    try { await api.post('/admin/courses', body); form.reset(); load(); } catch (err) { setError(errorText(err)); }
  };

  const edit = async (e: FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    const body = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, v]) => v !== ''));
    setError('');
    try { await api.patch(`/admin/courses/${id}`, body); setEditing(null); load(); } catch (err) { setError(errorText(err)); }
  };

  return (
    <section className="space-y-4">
      <h1>Courses and teachers</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <form onSubmit={create} className="card grid gap-3 md:grid-cols-2">
        <label className="font-semibold">Department
          <select name="department_id" className="input" required><option value="">Choose</option>
            {depts.map((d) => <option key={d._id} value={d._id}>{d.department_name}</option>)}</select></label>
        <label className="font-semibold">Course code<input name="course_code" className="input" required /></label>
        <label className="font-semibold">Course name<input name="course_name" className="input" required /></label>
        <label className="font-semibold">Semester (optional)<input name="semester" className="input" /></label>
        <button className="btn md:col-span-2">Add course</button>
      </form>
      {courses?.length === 0 && <p className="card">No courses yet.</p>}
      {courses?.map((c) => (
        <div key={c._id} className="card">
          <div className="flex items-center justify-between">
            <div><b>{c.course_code}</b> {c.course_name}{c.semester && <span className="text-ink-soft"> · Semester {c.semester}</span>}</div>
            <div className="flex gap-2"><button className="btn-outline" onClick={() => setEditing(editing === c._id ? null : c._id)}>Edit</button>
            <button className="btn-outline" aria-expanded={open === c._id} onClick={() => setOpen(open === c._id ? null : c._id)}>Teachers</button></div>
          </div>
          {editing === c._id && <form onSubmit={(e) => edit(e, c._id)} className="mt-3 grid gap-3 border-t border-blush-border pt-3 md:grid-cols-3">
            <label className="font-semibold">Code<input name="course_code" className="input" defaultValue={c.course_code} /></label>
            <label className="font-semibold">Name<input name="course_name" className="input" defaultValue={c.course_name} /></label>
            <label className="font-semibold">Semester<input name="semester" className="input" defaultValue={c.semester} /></label>
            <button className="btn md:col-span-3">Save changes</button></form>}
          {open === c._id && <Teachers course={c._id} faculty={faculty} />}
        </div>
      ))}
    </section>
  );
}
