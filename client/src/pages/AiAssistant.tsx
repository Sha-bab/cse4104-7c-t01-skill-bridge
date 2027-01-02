import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Chip, courseOf, Icon, PageHeader } from '../components/ui';
import AiStudyStudio from '../components/AiStudyStudio';

type Source = { source_type: 'approved_resource' | 'private_upload'; resource_id?: string; interaction_id?: string; title?: string };
type Cite = { chunk_id: string; title: string; section?: number; snippet: string };
type Msg = { q: string; a: string; grounded: boolean; takeaway?: string; follow_ups?: string[]; citations: Cite[] };
type Question = { question: string; options: { key: string; text: string }[]; correct_key: string; explanation: string };

const aiBtn = 'inline-flex items-center gap-2 rounded-btn bg-orchid-mist px-3.5 py-2 font-semibold text-orchid-deep hover:bg-orchid hover:text-ink disabled:opacity-60';
const Avatar = () => <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orchid text-ink"><Icon name="auto_awesome" className="!text-base" /></span>;

function renderInlineMd(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) return <strong key={i} className="font-semibold text-ink">{tok.slice(2, -2)}</strong>;
    if (tok.startsWith('`') && tok.endsWith('`')) return <code key={i} className="rounded bg-orchid-mist px-1.5 py-0.5 text-xs font-medium text-orchid-deep">{tok.slice(1, -1)}</code>;
    return <span key={i}>{tok}</span>;
  });
}

function RichAnswer({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed text-ink">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-0.5" />;
        if (/^#{1,3}\s+/.test(line)) {
          return <h4 key={i} className="pt-1 text-sm font-bold text-bridge-darkest">{renderInlineMd(line.replace(/^#{1,3}\s+/, ''))}</h4>;
        }
        if (/^(example|analogy|উদাহরণ)\s*[:：]/i.test(line)) {
          return (
            <div key={i} className="rounded-btn border border-orchid/40 bg-orchid-mist/70 px-3 py-2 text-xs leading-relaxed text-ink">
              <span className="mr-1.5 inline-flex items-center gap-1 font-bold uppercase tracking-wide text-orchid-deep">
                <Icon name="lightbulb" className="!text-sm" /> Example:
              </span>
              {renderInlineMd(line.replace(/^(example|analogy|উদাহরণ)\s*[:：]\s*/i, ''))}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bridge" />
              <p className="flex-1">{renderInlineMd(line.replace(/^[-*•]\s+/, ''))}</p>
            </div>
          );
        }
        if (/^\d+[.)]\s+/.test(line)) {
          const num = line.match(/^(\d+)/)?.[1];
          return (
            <div key={i} className="flex items-start gap-2 pl-0.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-bridge-mist text-[11px] font-bold text-bridge-deep">{num}</span>
              <p className="flex-1">{renderInlineMd(line.replace(/^\d+[.)]\s+/, ''))}</p>
            </div>
          );
        }
        return <p key={i}>{renderInlineMd(line)}</p>;
      })}
    </div>
  );
}

function AnswerBubble({
  msg,
  busy,
  onFollowUp,
}: {
  msg: Msg;
  busy: boolean;
  onFollowUp: (q: string) => void;
}) {
  const [openCite, setOpenCite] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const copy = async () => {
    const full = msg.takeaway ? `${msg.takeaway}\n\n${msg.a}` : msg.a;
    await navigator.clipboard.writeText(full);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(msg.a.replace(/[#*`]/g, ''));
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const followUps = msg.follow_ups?.length
    ? msg.follow_ups
    : msg.grounded
      ? ['Explain that even more simply', 'Give me an example from the note', 'Quiz me on this']
      : [];

  return (
    <div className="flex items-start gap-3">
      <Avatar />
      <div className="w-full max-w-2xl space-y-2.5 rounded-card rounded-tl-sm border border-blush-border bg-white p-4 shadow-sm">
        {!msg.grounded ? (
          <div className="space-y-1 text-sm text-ink">
            <p className="font-semibold text-amber-800">Not found in this note</p>
            <p className="text-ink-soft">I couldn&rsquo;t find that in the selected notes. Try rephrasing, asking a broader question, or picking another note.</p>
          </div>
        ) : (
          <>
            {msg.takeaway && (
              <div className="rounded-btn border border-bridge/30 bg-bridge-mist/80 px-3 py-2 text-xs font-semibold text-bridge-darkest">
                <span className="mr-1.5 uppercase tracking-wide text-bridge-deep">Key takeaway:</span>
                {msg.takeaway}
              </div>
            )}

            <RichAnswer text={msg.a} />

            {/* Action bar */}
            <div className="flex flex-wrap items-center gap-2 border-t border-blush-border/70 pt-2.5">
              <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1 rounded-btn border border-blush-border px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-bridge hover:text-bridge-deep">
                <Icon name={copied ? 'check' : 'content_copy'} className="!text-sm" /> {copied ? 'Copied!' : 'Copy'}
              </button>
              <button type="button" onClick={speak} className="inline-flex items-center gap-1 rounded-btn border border-blush-border px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-bridge hover:text-bridge-deep">
                <Icon name={speaking ? 'stop_circle' : 'volume_up'} className="!text-sm" /> {speaking ? 'Stop' : 'Listen'}
              </button>
              {msg.citations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Sources">
                  {msg.citations.map((c) => {
                    const active = openCite === c.chunk_id;
                    return (
                      <button
                        key={c.chunk_id}
                        type="button"
                        onClick={() => setOpenCite(active ? null : c.chunk_id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                          active ? 'bg-bridge-deep text-white' : 'bg-bridge-mist text-bridge-deep hover:bg-bridge/20'
                        }`}
                      >
                        <Icon name="menu_book" className="!text-xs" />
                        {c.section != null ? `Part ${c.section}` : c.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Inline source preview when a citation chip is clicked */}
            {openCite && (
              <div className="rounded-btn border border-bridge/30 bg-blush-page p-3 text-xs leading-relaxed text-ink-soft">
                {(() => {
                  const found = msg.citations.find((c) => c.chunk_id === openCite);
                  if (!found) return null;
                  return (
                    <>
                      <p className="mb-1 font-semibold text-bridge-deep">{found.title}{found.section != null && ` · Part ${found.section}`}</p>
                      <p>&ldquo;{found.snippet}…&rdquo;</p>
                    </>
                  );
                })()}
              </div>
            )}

            {/* Follow-up suggestions */}
            {followUps.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Keep exploring</p>
                <div className="flex flex-wrap gap-1.5">
                  {followUps.map((f) => (
                    <button
                      key={f}
                      type="button"
                      disabled={busy}
                      onClick={() => onFollowUp(f)}
                      className="rounded-full border border-orchid/40 bg-orchid-mist/70 px-3 py-1 text-xs font-semibold text-orchid-deep transition hover:bg-orchid hover:text-ink disabled:opacity-50"
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function Quiz({ questions }: { questions: Question[] }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Record<number, string>>({});
  const answered = Object.keys(picked).length;
  const score = questions.filter((q, n) => picked[n] === q.correct_key).length;
  const q = questions[i];
  const p = picked[i];
  if (!q) return null;
  return (
    <div className="space-y-4">
      <div className="space-y-1.5" aria-label="Quiz progress">
        <div className="flex justify-between text-ink-soft"><span>Question {i + 1} of {questions.length}</span><span>Score {score} / {answered}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-blush"><div className="bridge-gradient h-full transition-all" style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      </div>
      <fieldset className="card space-y-3 md:!p-8">
        <legend className="px-1 text-xl font-semibold">{q.question}</legend>
        {q.options.map((o) => {
          const right = o.key === q.correct_key;
          const cls = !p ? 'border-blush-border hover:border-bridge' : right ? 'border-emerald-600 bg-emerald-50' : o.key === p ? 'border-danger bg-danger-mist' : 'border-blush-border opacity-70';
          return (
            <button key={o.key} disabled={!!p} onClick={() => setPicked({ ...picked, [i]: o.key })}
              className={`flex w-full items-center gap-3 rounded-btn border px-4 py-3 text-left ${cls}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blush-page font-semibold">{o.key}</span>
              <span className="flex-1">{o.text}</span>
              {p && right && <span className="flex items-center gap-1 font-semibold text-emerald-700"><Icon name="check_circle" /> Correct</span>}
              {p && !right && o.key === p && <span className="flex items-center gap-1 font-semibold text-danger"><Icon name="cancel" /> Your answer</span>}
            </button>);
        })}
        {p && <p className="rounded-card bg-bridge-mist p-4"><b>Why: </b>{q.explanation}</p>}
      </fieldset>
      <div className="flex items-center justify-between">
        <button className="btn-outline" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
        {answered === questions.length
          ? <p className="rounded-card bg-emerald-50 px-4 py-2 font-semibold text-emerald-800" role="status">You scored {score} out of {questions.length}</p>
          : <button className="btn" disabled={!p || i === questions.length - 1} onClick={() => setI(i + 1)}>Next question</button>}
      </div>
    </div>
  );
}

export default function AiAssistant() {
  const [params] = useSearchParams();
  const [notes, setNotes] = useState<any[]>([]);
  const [privates, setPrivates] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [source, setSource] = useState<Source | null>(
    params.get('resource') ? { source_type: 'approved_resource', resource_id: params.get('resource')! } : null);
  const [mode, setMode] = useState<'ask' | 'summary' | 'quiz'>('ask');
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<Msg[]>([]);
  const [result, setResult] = useState<any>(null);
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState<'rag' | 'studio'>(() =>
    params.get('view') === 'rag' || params.get('resource') ? 'rag' : 'studio',
  );
  const end = useRef<HTMLDivElement>(null);

  const openStudio = () => { setSource(null); setView('studio'); setError(''); };
  const openRag = () => { setView('rag'); setError(''); };
  const navTabs = (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={view === 'studio' ? 'btn' : 'btn-outline'} onClick={openStudio}>Study notes studio</button>
      <button type="button" className={view === 'rag' ? 'btn' : 'btn-outline'} onClick={openRag}>RAG Q&amp;A</button>
      <Link className="btn-outline no-underline" to="/ai/history">History</Link>
    </div>
  );

  const loadPrivates = () => api.get('/ai/interactions', { params: { limit: 50 } })
    .then((r) => setPrivates(r.data.data.filter((x: any) => x.source_type === 'private_upload'))).catch(() => {});
  useEffect(() => { api.get('/resources', { params: { limit: 100 } }).then((r) => setNotes(r.data.data)).catch(() => {}); loadPrivates(); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [chat, busy]);

  const target = source && { source_type: source.source_type, resource_id: source.resource_id, interaction_id: source.interaction_id };
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); } };
  const choose = (s: Source | null) => { setSource(s); setChat([]); setResult(null); setMode('ask'); setError(''); };
  const upload = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => { const d = (await api.post('/ai/private-notes', f)).data.data; choose({ source_type: 'private_upload', interaction_id: d.interaction_id, title: d.title }); loadPrivates(); });
  };
  const ask = (e?: FormEvent, preset?: string) => {
    e?.preventDefault();
    const q = (preset ?? question).trim();
    if (!q || !target) return;
    run(async () => {
      const d = (await api.post('/ai/ask', { question: q, ...target })).data.data;
      setChat((c) => [...c, { q, a: d.answer, grounded: d.grounded, takeaway: d.takeaway, follow_ups: d.follow_ups ?? [], citations: d.citations ?? [] }]); setQuestion('');
    });
  };
  const generate = (type: 'summary' | 'quiz') => run(async () => {
    setResult(null);
    const d = (await api.post('/ai/interactions', { interaction_type: type, ...target, options: type === 'quiz' ? { count } : undefined })).data.data;
    setResult({ type, ...d.result });
  });

  const selected = notes.find((n) => n._id === source?.resource_id);
  const title = source?.title ?? selected?.title ?? 'Selected note';
  const ready = (n: any) => !n.index_status || n.index_status === 'indexed';
  const shown = notes.filter((n) => n.title.toLowerCase().includes(filter.toLowerCase()));

  if (!source) return (
    <section className="space-y-6">
      <PageHeader title="AI study assistant" sub="Ask questions about a note and get answers with sources, or turn notes into structured study guides, summaries, explanations, and quizzes.">
        {navTabs}
      </PageHeader>
      {view === 'studio' ? <AiStudyStudio /> : (<>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="card flex flex-col gap-4 lg:col-span-7">
          <h2 className="text-xl font-semibold">Choose an approved note</h2>
          <input className="input !mt-0" aria-label="Filter notes" placeholder="Filter by title" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <div className="max-h-96 space-y-3 overflow-y-auto">
            {shown.length === 0 && <p className="text-ink-soft">No approved notes found.</p>}
            {shown.map((n) => (
              <button key={n._id} disabled={!ready(n)} onClick={() => choose({ source_type: 'approved_resource', resource_id: n._id })}
                className="block w-full rounded-card border border-blush-border bg-blush-page/50 p-4 text-left hover:bg-white hover:shadow-md disabled:opacity-60">
                <span className="flex flex-wrap items-center gap-2"><Chip>{courseOf(n).split(' ')[0] || 'Note'}</Chip>
                  {!ready(n) && <span className="text-xs text-amber-800">Preparing for AI…</span>}</span>
                <span className="mt-1 block font-semibold">{n.title}</span></button>))}
          </div>
        </div>
        <div className="card flex flex-col gap-4 lg:col-span-5">
          <div><h2 className="text-xl font-semibold">Upload a private note</h2><p className="text-ink-soft">Study your own handouts without publishing them. Only you can see this note.</p></div>
          <form onSubmit={upload} className="space-y-3 rounded-card border-2 border-dashed border-blush-border bg-blush-page p-5 text-center">
            <Icon name="lock" className="!text-3xl text-orchid-deep" />
            <input className="input" name="file" type="file" accept="application/pdf" required aria-label="Private PDF" />
            <p className="text-ink-soft">PDF only</p>
            <button className={aiBtn} disabled={busy}>{busy ? 'Uploading…' : 'Upload privately'}</button></form>
          {privates.length > 0 && <div className="space-y-2"><h3 className="font-semibold">Your private notes</h3>
            {privates.map((p) => (
              <button key={p.id} onClick={() => choose({ source_type: 'private_upload', interaction_id: p.id, title: p.title })}
                className="flex w-full items-center gap-2 rounded-card border border-blush-border bg-blush-page/50 p-3 text-left hover:bg-white">
                <Icon name="picture_as_pdf" className="text-orchid-deep" /><span className="flex-1 font-semibold">{p.title}</span><Chip tone="orchid">Private</Chip></button>))}</div>}
        </div>
      </div>
      </>)}
    </section>
  );

  return (
    <section className="space-y-4">
      <PageHeader title="AI study assistant" sub="Ask questions about a note and get answers with sources, or turn notes into structured study guides, summaries, explanations, and quizzes.">
        {navTabs}
      </PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <aside className="card space-y-4 lg:col-span-4">
          <div className="space-y-1"><p className="text-xs uppercase tracking-wider text-ink-soft">Source</p>
            <h2 className="text-lg font-semibold">{title}</h2>
            {source.source_type === 'private_upload' ? <Chip tone="orchid">Private · only you</Chip> : selected && <Chip>{courseOf(selected).split(' ')[0]}</Chip>}</div>
          <div className="space-y-2">
            {([['ask', 'chat_bubble', 'Ask a question'], ['summary', 'summarize', 'Summary'], ['quiz', 'quiz', 'Practice quiz']] as const).map(([m, ic, label]) => (
              <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setResult(null); setError(''); }}
                className={`flex w-full items-center gap-3 rounded-btn px-3 py-2.5 font-semibold ${mode === m ? 'bg-orchid-mist text-orchid-deep' : 'hover:bg-blush-page'}`}><Icon name={ic} />{label}</button>))}
          </div>
          <button className="btn-outline w-full" onClick={() => choose(null)}>Change source</button>
          <p className="text-xs text-ink-soft">Suggestions only; not guaranteed exam content.</p>
        </aside>
        <div className="space-y-4 lg:col-span-8">
          {error && <p role="alert" className="error">{error}</p>}
          {mode === 'ask' && <div className="card flex min-h-[26rem] flex-col !p-0">
            <div className="flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite">
              {chat.length === 0 && <div className="flex items-start gap-3"><Avatar /><div className="space-y-3"><p>Ask me anything about <b>{title}</b>. I'll answer only from this note and show my sources.</p>
                <div className="flex flex-wrap gap-2">{['Summarize the main ideas', 'What are the key definitions?', 'What might an exam ask?'].map((s) => <button key={s} className={aiBtn} disabled={busy} onClick={() => ask(undefined, s)}>{s}</button>)}</div></div></div>}
              {chat.map((m, n) => (
                <div key={n} className="space-y-3">
                  <p className="ml-auto w-fit max-w-lg rounded-card rounded-br-sm bg-bridge-deep px-4 py-3 text-white">{m.q}</p>
                  <AnswerBubble msg={m} busy={busy} onFollowUp={(nextQ) => ask(undefined, nextQ)} />
                </div>))}
              {busy && (
                <div className="flex items-center gap-3">
                  <Avatar />
                  <div className="flex items-center gap-2 rounded-card border border-blush-border bg-white px-4 py-3 text-sm text-ink-soft" role="status">
                    <span>Thinking from your note</span>
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-orchid-deep [animation-delay:0ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-orchid-deep [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-orchid-deep [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              )}
              <div ref={end} />
            </div>
            <form onSubmit={ask} className="flex gap-2 border-t border-blush-border p-4">
              <input className="input !mt-0" aria-label="Ask a question" placeholder="Ask a question about this note" value={question} onChange={(e) => setQuestion(e.target.value)} />
              <button className="btn" disabled={busy || !question.trim()}>Ask</button></form>
          </div>}
          {mode === 'summary' && <div className="space-y-4">
            <button className={aiBtn} disabled={busy} onClick={() => generate('summary')}><Icon name="auto_awesome" />{busy ? 'Generating…' : result ? 'Regenerate summary' : 'Generate summary'}</button>
            {result?.type === 'summary' && <div className="card space-y-4">
              <div><h2 className="text-lg font-semibold">Summary</h2><p>{result.summary}</p></div>
              <div className="rounded-card bg-orchid-mist p-4"><h2 className="font-semibold text-orchid-deep">In simple words</h2><p>{result.easy_explanation}</p></div>
              <div><h2 className="font-semibold">Key points</h2><ul className="list-disc pl-5">{result.key_points?.map((k: string, n: number) => <li key={n}>{k}</li>)}</ul></div></div>}
          </div>}
          {mode === 'quiz' && <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 font-semibold">Questions
                <select className="input !mt-0 w-20" value={count} onChange={(e) => setCount(+e.target.value)}>{[3, 5, 8, 10].map((n) => <option key={n}>{n}</option>)}</select></label>
              <button className={aiBtn} disabled={busy} onClick={() => generate('quiz')}><Icon name="auto_awesome" />{busy ? 'Generating…' : result ? 'New quiz' : 'Generate quiz'}</button></div>
            {result?.type === 'quiz' && <Quiz key={result.questions?.[0]?.question} questions={result.questions} />}
          </div>}
        </div>
      </div>
    </section>
  );
}
