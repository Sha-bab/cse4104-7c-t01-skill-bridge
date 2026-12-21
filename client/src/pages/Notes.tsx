import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { courseOf } from '../components/ui';

export default function Notes() {
  const [q, setQ] = useState('');
  const [courseId, setCourseId] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [courses, setCourses] = useState<any[]>([]);
  const [rows, setRows] = useState<any[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/courses', { params: { limit: 100 } }).then((r) => setCourses(r.data.data)).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/resources', { params: { q: q || undefined, course_id: courseId || undefined, sort, page, limit: 12 } })
        .then((r) => { setRows(r.data.data); setTotal(r.data.meta?.total ?? 0); setError(''); })
        .catch((e) => setError(errorText(e)));
    }, 300);
    return () => clearTimeout(t);
  }, [q, courseId, sort, page]);

  return (
    <section className="space-y-4">
      <h1>Notes library</h1>
      <div className="flex flex-wrap gap-3">
        <input className="input !mt-0 w-64" placeholder="Search notes" aria-label="Search notes" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input !mt-0 w-56" aria-label="Course" value={courseId} onChange={(e) => { setCourseId(e.target.value); setPage(1); }}>
          <option value="">All courses</option>
          {courses.map((c) => <option key={c._id} value={c._id}>{c.course_code} {c.course_name}</option>)}
        </select>
        <select className="input !mt-0 w-40" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Most recent</option><option value="rating">Top rated</option>
        </select>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {!rows && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p className="card">No notes match yet. Try another filter or <Link className="underline" to="/notes/upload">upload one</Link>.</p>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows?.map((r) => (
          <Link key={r._id} to={`/notes/${r._id}`} className="card transition hover:-translate-y-0.5 hover:shadow-md">
            <h2 className="text-lg font-semibold">{r.title}</h2>
            <p className="text-ink-soft">{courseOf(r)}</p>
            {r.section && <p className="text-ink-soft">Section {r.section}</p>}
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span>
        <button className="btn-outline" disabled={page * 12 >= total} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </section>
  );
}
