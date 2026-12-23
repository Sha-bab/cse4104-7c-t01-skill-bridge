import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText, openPdf } from '../services/api';
import { Chip, courseOf, Icon, nameOf, Stars, StarPicker } from '../components/ui';

export default function NoteDetail() {
  const { id } = useParams();
  const [note, setNote] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [star, setStar] = useState(5);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const load = useCallback(() => {
    api.get(`/resources/${id}`).then((r) => setNote(r.data.data)).catch((e) => setError(errorText(e)));
    api.get(`/resources/${id}/reviews`).then((r) => setReviews(r.data.data)).catch(() => {});
  }, [id]);
  useEffect(load, [load]);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setInfo('');
    try { await api.put(`/resources/${id}/reviews`, { star_value: star, review_text: text || undefined }); setInfo('Review saved.'); load(); }
    catch (err) { setError(errorText(err)); }
  };
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.star_value, 0) / reviews.length).toFixed(1) : null;
  const c = note && typeof note.course_id === 'object' ? note.course_id : null;
  const meta: [string, string | undefined][] = note ? [['Course', courseOf(note)], ['Teacher', nameOf(note.faculty_id, '') || undefined],
    ['Semester', c?.semester], ['Section', note.section], ['Uploaded by', nameOf(note.uploader_id, '') || undefined]] : [];
  return (
    <section className="space-y-4">
      <Link to="/notes" className="inline-flex items-center gap-1 font-semibold"><Icon name="arrow_back" /> Back to notes library</Link>
      {error && <p role="alert" className="error">{error}</p>}
      {note && <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <div className="card space-y-3">
            <div className="flex flex-wrap gap-2"><Chip>{courseOf(note).split(' ')[0]}</Chip>{note.section && <Chip tone="rose">Section {note.section}</Chip>}</div>
            <h1>{note.title}</h1>
            {note.description && <p className="text-base">{note.description}</p>}
            <div className="flex flex-wrap items-center gap-3 rounded-card bg-blush-page p-4">
              <Icon name="picture_as_pdf" className="!text-3xl text-bridge-deep" />
              <span className="min-w-0 flex-1 truncate font-semibold">{note.original_name ?? `${note.title}.pdf`}</span>
              <button className="btn" onClick={() => openPdf(`/resources/${id}/download`, note.title).catch((e) => setError(errorText(e)))}><Icon name="download" /> Download PDF</button>
            </div>
          </div>
          <div className="card space-y-4">
            <div><h2 className="text-xl font-semibold">Student reviews</h2>
              <p className="text-ink-soft">{avg ? `Average ${avg} from ${reviews.length} review${reviews.length > 1 ? 's' : ''}` : 'No reviews yet. Be the first.'}</p></div>
            {reviews.map((r) => (
              <div key={r._id} className="space-y-1 border-t border-blush-border pt-3">
                <div className="flex items-center gap-2"><b>{nameOf(r.reviewer_id)}</b><span className="text-xs text-ink-soft">{r.created_at && new Date(r.created_at).toLocaleDateString()}</span></div>
                <Stars value={r.star_value} />{r.review_text && <p>{r.review_text}</p>}</div>))}
            <form onSubmit={submit} className="space-y-3 border-t border-blush-border pt-4">
              <h3 className="font-semibold">Rate this note</h3>
              {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}
              <StarPicker value={star} onChange={setStar} />
              <textarea className="input" rows={3} aria-label="Review" placeholder="What helped (or didn't)? Optional." value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn">Submit review</button></form>
          </div>
        </div>
        <aside className="flex flex-col gap-6 lg:col-span-4">
          <div className="card space-y-2"><h2 className="font-semibold">Note details</h2>
            <dl className="space-y-2">{meta.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs uppercase tracking-wider text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></div>
          <div className="card space-y-3 !bg-orchid-mist">
            <h2 className="flex items-center gap-2 font-semibold text-orchid-deep"><Icon name="auto_awesome" /> Study with AI</h2>
            <p>Ask questions about this note and get answers with sources, or make a summary and quiz.</p>
            <Link className="btn block text-center no-underline !text-white" to={`/ai?resource=${id}`}>Ask AI about this note</Link></div>
        </aside>
      </div>}
    </section>
  );
}
