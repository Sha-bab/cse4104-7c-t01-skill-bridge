import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText, openPdf } from '../services/api';
import { courseOf, Stars } from '../components/ui';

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
    try {
      await api.put(`/resources/${id}/reviews`, { star_value: star, review_text: text || undefined });
      setInfo('Review saved.'); load();
    } catch (err) { setError(errorText(err)); }
  };
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.star_value, 0) / reviews.length).toFixed(1) : null;

  return (
    <section className="space-y-4">
      {error && <p role="alert" className="error">{error}</p>}
      {note && <div className="card space-y-2">
        <h1>{note.title}</h1>
        <p className="text-ink-soft">{courseOf(note)}{note.section && ` · Section ${note.section}`}</p>
        {note.description && <p>{note.description}</p>}
        {avg && <p>Average rating {avg} from {reviews.length} review(s)</p>}
        <button className="btn" onClick={() => openPdf(`/resources/${id}/download`, note.title).catch((e) => setError(errorText(e)))}>Download PDF</button>
        <Link className="btn-outline ml-2 inline-block" to={`/ai?resource=${id}`}>Ask AI about this note</Link>
      </div>}
      <form onSubmit={submit} className="card space-y-3">
        <h2 className="text-lg font-semibold">Rate this note</h2>
        {info && <p role="status" className="rounded-card bg-bridge-mist p-3">{info}</p>}
        <label className="block font-semibold">Stars
          <select className="input w-32" value={star} onChange={(e) => setStar(+e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label className="block font-semibold">Review (optional)
          <textarea className="input" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <button className="btn">Submit review</button>
      </form>
      <div className="space-y-2">
        {reviews.map((r) => (
          <div key={r._id} className="card"><Stars value={r.star_value} />{r.review_text && <p className="mt-1">{r.review_text}</p>}</div>
        ))}
      </div>
    </section>
  );
}
