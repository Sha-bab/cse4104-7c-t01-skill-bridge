import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { PageHeader } from '../components/ui';
import { Quiz } from './AiAssistant';

const typeLabel: Record<string, string> = { ask: 'Questions', qa: 'Questions', summary: 'Summary', quiz: 'Quiz' };
const parse = (s: unknown) => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch { return null; } };

function Output({ o }: { o: any }) {
  if (o.output_type === 'qa') return (
    <div className="space-y-2">
      <p className="ml-auto w-fit max-w-[85%] rounded-card bg-bridge-mist p-3">{o.prompt}</p>
      <div className="card max-w-[85%] space-y-2"><p className="whitespace-pre-wrap">{o.response}</p>
        {o.citations?.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="Sources">{o.citations.map((c: any, i: number) =>
          <li key={c.chunk_id ?? i} title={c.snippet} className="rounded-full bg-bridge-mist px-2.5 py-1 text-xs font-semibold text-bridge-deep">{c.title}</li>)}</ul>}</div>
    </div>);
  const r = parse(o.response);
  if (o.output_type === 'summary' && r) return (
    <div className="card space-y-2"><h3 className="font-semibold">Summary</h3><p>{r.summary}</p>
      <h3 className="font-semibold">In simple words</h3><p>{r.easy_explanation}</p>
      <ul className="list-disc pl-5">{r.key_points?.map((k: string, i: number) => <li key={i}>{k}</li>)}</ul></div>);
  if (o.output_type === 'quiz' && r?.questions) return <Quiz questions={r.questions} />;
  return <p className="card whitespace-pre-wrap">{String(o.response)}</p>;
}

export default function AiHistory() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [open, setOpen] = useState<any>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get('/ai/interactions', { params: { limit: 50 } }).then((r) => setRows(r.data.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);
  const view = (id: string) => { setError(''); api.get(`/ai/interactions/${id}`).then((r) => setOpen(r.data.data)).catch((e) => setError(errorText(e))); };
  const del = async (id: string) => {
    if (!window.confirm('Delete this thread? Private uploads in it are deleted too.')) return;
    try { await api.delete(`/ai/interactions/${id}`); if (open?.id === id) setOpen(null); load(); } catch (e) { setError(errorText(e)); }
  };
  return (
    <section className="space-y-4">
      <PageHeader title="AI study assistant" sub="View or delete your past RAG Q&A conversations, summaries, and quizzes.">
        <div className="flex flex-wrap gap-2">
          <Link className="btn-outline no-underline" to="/ai">Study notes studio</Link>
          <Link className="btn-outline no-underline" to="/ai?view=rag">RAG Q&amp;A</Link>
          <span className="btn cursor-default">History</span>
        </div>
      </PageHeader>
      {error && <p role="alert" className="error">{error}</p>}
      {rows?.length === 0 && <p className="card">Nothing yet. Ask a question or generate a summary and it will show up here.</p>}
      <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
        <ul className="space-y-2" aria-label="Past threads">
          {rows?.map((r) => (
            <li key={r.id} className={`card !p-3 ${open?.id === r.id ? 'border-bridge' : ''}`}>
              <button className="w-full text-left" onClick={() => view(r.id)}><b>{r.title}</b>
                <span className="block text-xs text-ink-soft">{typeLabel[r.interaction_type] ?? r.interaction_type} · {new Date(r.created_at).toLocaleDateString()}{r.source_type === 'private_upload' && ' · Private'}</span></button>
              <button className="mt-1 text-xs text-danger underline" onClick={() => del(r.id)}>Delete</button></li>))}
        </ul>
        <div className="space-y-3">
          {!open && rows?.length ? <p className="card">Choose a thread to read it.</p> : null}
          {open?.outputs?.map((o: any) => <Output key={o.id} o={o} />)}
        </div>
      </div>
    </section>
  );
}
