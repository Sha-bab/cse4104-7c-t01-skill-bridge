import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorText } from '../services/api';

type Source = { source_type: 'approved_resource' | 'private_upload'; resource_id?: string; interaction_id?: string; title?: string };
type Cite = { chunk_id: string; title: string; section?: number; snippet: string };
type Msg = { q: string; a: string; grounded: boolean; citations: Cite[] };
type Question = { question: string; options: { key: string; text: string }[]; correct_key: string; explanation: string };

const aiBtn = 'rounded-btn bg-orchid-mist px-3.5 py-2 font-semibold text-orchid-deep hover:bg-orchid hover:text-ink disabled:opacity-60';

function Quiz({ questions }: { questions: Question[] }) {
  const [picked, setPicked] = useState<Record<number, string>>({});
  return (
    <div className="space-y-4">
      {questions.map((q, i) => {
        const p = picked[i];
        return (
          <fieldset key={i} className="card space-y-2">
            <legend className="px-1 font-semibold">{i + 1}. {q.question}</legend>
            {q.options.map((o) => {
              const state = !p ? '' : o.key === q.correct_key ? 'border-emerald-600 bg-emerald-50' : o.key === p ? 'border-danger bg-danger-mist' : '';
              return (
                <button key={o.key} disabled={!!p} onClick={() => setPicked({ ...picked, [i]: o.key })}
                  className={`block w-full rounded-btn border border-blush-border px-3 py-2 text-left hover:border-bridge ${state}`}>
                  <b>{o.key}.</b> {o.text}
                  {p && o.key === q.correct_key && <span> ✓ Correct answer</span>}
                  {p && o.key === p && o.key !== q.correct_key && <span> ✗ Your answer</span>}
                </button>
              );
            })}
            {p && <p className="rounded-card bg-bridge-mist p-3">{q.explanation}</p>}
          </fieldset>
        );
      })}
    </div>
  );
}

export default function AiAssistant() {
  const [params] = useSearchParams();
  const [notes, setNotes] = useState<any[]>([]);
  const [source, setSource] = useState<Source | null>(
    params.get('resource') ? { source_type: 'approved_resource', resource_id: params.get('resource')! } : null);
  const [mode, setMode] = useState<'ask' | 'summary' | 'quiz'>('ask');
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<Msg[]>([]);
  const [result, setResult] = useState<any>(null);
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/resources', { params: { limit: 100 } }).then((r) => setNotes(r.data.data)).catch(() => {}); }, []);
  const target = source && { source_type: source.source_type, resource_id: source.resource_id, interaction_id: source.interaction_id };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const pick = (m: typeof mode) => { setMode(m); setResult(null); setError(''); };

  const upload = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      const d = (await api.post('/ai/private-notes', f)).data.data;
      setSource({ source_type: 'private_upload', interaction_id: d.interaction_id, title: d.title });
      setChat([]); setResult(null);
    });
  };
  const ask = (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || !target) return;
    run(async () => {
      const d = (await api.post('/ai/ask', { question: q, ...target })).data.data;
      setChat((c) => [...c, { q, a: d.answer, grounded: d.grounded, citations: d.citations ?? [] }]);
      setQuestion('');
    });
  };
  const generate = (type: 'summary' | 'quiz') => run(async () => {
    setResult(null);
    const options = type === 'quiz' ? { count } : undefined;
    const d = (await api.post('/ai/interactions', { interaction_type: type, ...target, options })).data.data;
    setResult({ type, ...d.result });
  });

  const selected = notes.find((n) => n._id === source?.resource_id);
  return (
    <section className="space-y-4">
      <h1>AI assistant</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-2">
          <h2 className="font-semibold">Use an approved note</h2>
          <select className="input" aria-label="Approved note" value={source?.source_type === 'approved_resource' ? source.resource_id ?? '' : ''}
            onChange={(e) => { setSource(e.target.value ? { source_type: 'approved_resource', resource_id: e.target.value } : null); setChat([]); setResult(null); }}>
            <option value="">Choose a note</option>
            {notes.map((n) => <option key={n._id} value={n._id}>{n.title}</option>)}
          </select>
          {selected?.index_status && selected.index_status !== 'indexed' &&
            <p className="rounded-card bg-amber-50 p-3">This note is still being prepared for AI ({selected.index_status}). Try again in a minute.</p>}
        </div>
        <form onSubmit={upload} className="card space-y-2">
          <h2 className="font-semibold">Or upload a private PDF</h2>
          <input className="input" name="file" type="file" accept="application/pdf" required aria-label="Private PDF" />
          <button className={aiBtn} disabled={busy}>{busy ? 'Working…' : 'Upload privately'}</button>
          <p className="text-ink-soft">Only you can see this note.</p>
        </form>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {!source ? <p className="card">Choose or upload a note to begin.</p> : <>
        <p className="font-semibold">Source: {source.title ?? selected?.title ?? 'selected note'}</p>
        <div role="tablist" className="flex gap-2">
          {(['ask', 'summary', 'quiz'] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => pick(m)}
              className={mode === m ? 'btn capitalize' : 'btn-outline capitalize'}>{m === 'ask' ? 'Ask a question' : m}</button>
          ))}
        </div>

        {mode === 'ask' && <>
          {chat.map((m, i) => (
            <div key={i} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-card bg-bridge-mist p-3">{m.q}</p>
              <div className="card max-w-[85%] space-y-2">
                {m.grounded ? <p className="whitespace-pre-wrap">{m.a}</p>
                  : <p>I couldn't find this in the selected notes. Try rephrasing, or pick a different note.</p>}
                {m.grounded && m.citations.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="Sources">
                  {m.citations.map((c) => (
                    <li key={c.chunk_id} title={c.snippet} className="rounded-full bg-bridge-mist px-2.5 py-1 text-xs font-semibold text-bridge-deep">
                      {c.title}{c.section != null && ` · part ${c.section}`}</li>))}
                </ul>}
              </div>
            </div>
          ))}
          <form onSubmit={ask} className="flex gap-2">
            <input className="input !mt-0" aria-label="Your question" placeholder="Ask about this note" value={question} onChange={(e) => setQuestion(e.target.value)} />
            <button className={aiBtn} disabled={busy || !question.trim()}>{busy ? 'Thinking…' : 'Ask'}</button>
          </form>
        </>}

        {mode === 'summary' && <>
          <button className={aiBtn} disabled={busy} onClick={() => generate('summary')}>{busy ? 'Generating…' : 'Generate summary'}</button>
          {result?.type === 'summary' && <div className="card space-y-3">
            <div><h2 className="font-semibold">Summary</h2><p>{result.summary}</p></div>
            <div><h2 className="font-semibold">In simple words</h2><p>{result.easy_explanation}</p></div>
            <ul className="list-disc pl-5">{result.key_points?.map((k: string, i: number) => <li key={i}>{k}</li>)}</ul>
          </div>}
        </>}

        {mode === 'quiz' && <>
          <div className="flex items-center gap-2">
            <label>Questions <select className="input !mt-0 inline w-20" value={count} onChange={(e) => setCount(+e.target.value)}>
              {[3, 5, 8, 10].map((n) => <option key={n}>{n}</option>)}</select></label>
            <button className={aiBtn} disabled={busy} onClick={() => generate('quiz')}>{busy ? 'Generating…' : 'Generate quiz'}</button>
          </div>
          {result?.type === 'quiz' && <Quiz key={result.questions?.[0]?.question} questions={result.questions} />}
        </>}
      </>}
    </section>
  );
}
