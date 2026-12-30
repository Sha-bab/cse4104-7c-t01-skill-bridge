import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Chip, courseOf, Icon, PageHeader } from '../components/ui';
import TeacherSelect from '../components/TeacherSelect';

export default function Notes() {
  const [f, setF] = useState({ q: '', course_id: '', faculty_id: '', semester: '', section: '', sort: 'recent' });
  const [page, setPage] = useState(1);
  const [courses, setCourses] = useState<any[]>([]);
  const [rows, setRows] = useState<any[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const set = (k: string, v: string) => { setF((o) => ({ ...o, [k]: v, ...(k === 'course_id' ? { faculty_id: '' } : {}) })); setPage(1); };

  useEffect(() => { api.get('/courses', { params: { limit: 100 } }).then((r) => setCourses(r.data.data)).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
      api.get('/resources', { params: { ...params, page, limit: 12 } })
        .then((r) => { setRows(r.data.data); setTotal(r.data.meta?.total ?? 0); setError(''); }).catch((e) => setError(errorText(e)));
    }, 300);
    return () => clearTimeout(t);
  }, [f, page]);

  const clear = () => { setF({ q: '', course_id: '', faculty_id: '', semester: '', section: '', sort: 'recent' }); setPage(1); };
  return (
    <section className="space-y-6">
      <PageHeader title="Notes library" sub="Browse admin-approved lecture notes by course, teacher, semester and section.">
        <Link className="btn-outline no-underline" to="/my-notes">My notes</Link>
        <Link className="btn no-underline !text-white" to="/notes/upload"><Icon name="upload_file" /> Upload note</Link>
      </PageHeader>
      <div className="card grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <label className="col-span-2 block font-semibold">Search notes<input className="input" placeholder="Title or keyword" value={f.q} onChange={(e) => set('q', e.target.value)} /></label>
        <label className="block font-semibold">Course
          <select className="input" value={f.course_id} onChange={(e) => set('course_id', e.target.value)}>
            <option value="">All courses</option>{courses.map((c) => <option key={c._id} value={c._id}>{c.course_code}</option>)}</select></label>
        <TeacherSelect courseId={f.course_id} name="teacher" value={f.faculty_id} onChange={(v) => set('faculty_id', v)} />
        <label className="block font-semibold">Semester<input className="input" value={f.semester} onChange={(e) => set('semester', e.target.value)} /></label>
        <label className="block font-semibold">Section<input className="input" value={f.section} onChange={(e) => set('section', e.target.value)} /></label>
        <label className="block font-semibold">Sort
          <select className="input" value={f.sort} onChange={(e) => set('sort', e.target.value)}><option value="recent">Most recent</option><option value="rating">Top rated</option></select></label>
        <button className="btn-outline self-end" onClick={clear}>Clear filters</button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {!rows && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p className="card">No notes match these filters. Clear a filter or <Link className="underline" to="/notes/upload">upload one</Link>.</p>}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {rows?.map((r) => (
          <Link key={r._id} to={`/notes/${r._id}`} className="card flex flex-col gap-2 no-underline transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex flex-wrap gap-2"><Chip>{courseOf(r).split(' ')[0] || 'Note'}</Chip>{r.section && <Chip tone="rose">Section {r.section}</Chip>}</div>
            <h2 className="text-lg font-semibold !text-ink">{r.title}</h2>
            {r.description && <p className="line-clamp-2 text-ink-soft">{r.description}</p>}
            <p className="mt-auto flex items-center gap-1 font-semibold text-bridge-deep"><Icon name="picture_as_pdf" /> View note</p>
          </Link>))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <button className="btn-outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {Math.max(1, Math.ceil(total / 12))}</span>
        <button className="btn-outline" disabled={page * 12 >= total} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </section>
  );
}
