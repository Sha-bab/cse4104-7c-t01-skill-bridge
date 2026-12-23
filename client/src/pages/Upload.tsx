import { DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Icon, PageHeader } from '../components/ui';
import TeacherSelect from '../components/TeacherSelect';

export default function Upload() {
  const go = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [course, setCourse] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  useEffect(() => { api.get('/courses', { params: { limit: 100 } }).then((r) => setCourses(r.data.data)).catch((e) => setError(errorText(e))); }, []);

  const pick = (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf') { setError('Only PDF files are accepted.'); return; }
    setError(''); setFile(f);
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) { setError('Choose a PDF first.'); return; }
    const f = new FormData(e.currentTarget);
    f.set('file', file);
    for (const [k, v] of [...f]) if (v === '') f.delete(k);
    setBusy(true); setError('');
    try { await api.post('/resources', f); go('/my-notes'); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <Link to="/notes" className="inline-flex items-center gap-1 font-semibold"><Icon name="arrow_back" /> Back to notes library</Link>
      <PageHeader title="Upload a course note" sub="Share lecture notes with your classmates. An admin reviews every note before it goes live." />
      {error && <p role="alert" className="error">{error}</p>}
      <form onSubmit={submit} className="space-y-6">
        <div className="card space-y-3"><h2 className="text-lg font-semibold">1. Select file</h2>
          <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
            className={`flex flex-col items-center gap-2 rounded-card border-2 border-dashed p-8 text-center ${over ? 'border-bridge bg-bridge-mist' : 'border-blush-border bg-blush-page'}`}>
            <Icon name={file ? 'picture_as_pdf' : 'cloud_upload'} className="!text-4xl text-bridge-deep" />
            {file ? <p className="font-semibold">{file.name} <span className="font-normal text-ink-soft">· {(file.size / 1048576).toFixed(1)} MB</span></p>
              : <p className="font-semibold">Drop your PDF here, or click to browse</p>}
            <p className="text-ink-soft">PDF only · up to 20 MB</p>
            <button type="button" className="btn-outline" onClick={() => input.current?.click()}>{file ? 'Choose a different file' : 'Browse files'}</button>
            <input ref={input} type="file" accept="application/pdf" className="sr-only" aria-label="PDF file" onChange={(e) => pick(e.target.files?.[0])} />
          </div></div>
        <div className="card space-y-4"><h2 className="text-lg font-semibold">2. Note details</h2>
          <label className="block font-semibold">Title<input className="input" name="title" required /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block font-semibold">Course
              <select className="input" name="course_id" required value={course} onChange={(e) => setCourse(e.target.value)}><option value="">Choose a course</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.course_code} {c.course_name}</option>)}</select></label>
            <TeacherSelect courseId={course} label="Teacher (optional)" />
          </div>
          <label className="block font-semibold">Section (optional)<input className="input" name="section" /></label>
          <label className="block font-semibold">Description (optional)<textarea className="input" name="description" rows={3} /></label></div>
        <div className="flex justify-end gap-3"><Link className="btn-outline no-underline" to="/notes">Cancel</Link>
          <button className="btn" disabled={busy}>{busy ? 'Uploading…' : 'Submit for review'}</button></div>
      </form>
    </section>
  );
}
