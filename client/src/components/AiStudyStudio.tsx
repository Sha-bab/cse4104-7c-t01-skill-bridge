import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Chip, Icon } from '../components/ui';

type Language = 'en' | 'bn';
type DetailLevel = 'simple' | 'detailed';
type SourceMode = 'paste' | 'upload' | 'my_note';
type StudioTab = 'notes' | 'summary' | 'explain' | 'quiz';

interface Section { heading: string; content: string; }
interface QuizQuestion { question: string; options: string[]; answerIndex: number; explanation: string; }
interface MySourceNote { id: string; title: string; approval_status: string; }
interface Quota { day: string; used: number; limit: number; remaining: number; }

const aiBtn = 'inline-flex items-center gap-2 rounded-btn bg-orchid-mist px-3.5 py-2 font-semibold text-orchid-deep hover:bg-orchid hover:text-ink disabled:opacity-60';

export default function AiStudyStudio() {
  const [language, setLanguage] = useState<Language>('en');
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('simple');
  const [sourceMode, setSourceMode] = useState<SourceMode>('paste');
  const [title, setTitle] = useState('Study Notes');
  const [sourceText, setSourceText] = useState('');
  const [sourceType, setSourceType] = useState<'pdf' | 'txt' | 'paste' | 'my_note'>('paste');
  const [sourceResourceId, setSourceResourceId] = useState<string | undefined>();
  const [file, setFile] = useState<File | null>(null);
  const [mySources, setMySources] = useState<MySourceNote[]>([]);
  const [pickedSourceId, setPickedSourceId] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
  const [sectionIndex, setSectionIndex] = useState(0);

  const [tab, setTab] = useState<StudioTab>('notes');
  const [notesOutput, setNotesOutput] = useState('');
  const [summaryOutput, setSummaryOutput] = useState('');
  const [explainOutput, setExplainOutput] = useState('');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const [quota, setQuota] = useState<Quota | null>(null);
  const [badge, setBadge] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadMeta = useCallback(() => {
    api.get('/ai-notes/quota').then((r) => setQuota(r.data.data)).catch(() => {});
    api.get('/ai-notes/my-sources').then((r) => setMySources(r.data.data)).catch(() => {});
  }, []);

  useEffect(() => { loadMeta(); }, [loadMeta]);

  const extractSource = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      let res;
      if (sourceMode === 'upload') {
        if (!file) throw new Error('Select a PDF or .txt file (max 5 MB).');
        if (file.size > 5 * 1024 * 1024) throw new Error('File must be 5 MB or less.');
        const form = new FormData();
        form.append('file', file);
        if (title.trim()) form.append('title', title.trim());
        res = await api.post('/ai-notes/extract', form);
      } else if (sourceMode === 'my_note') {
        if (!pickedSourceId) throw new Error('Select one of your uploaded notes.');
        res = await api.post('/ai-notes/extract', { source_resource_id: pickedSourceId });
      } else {
        if (sourceText.trim().length < 20) throw new Error('Paste at least 20 characters of study material.');
        res = await api.post('/ai-notes/extract', { source_text: sourceText, title: title.trim() || 'Pasted Notes' });
      }
      const d = res.data.data;
      setTitle(d.title);
      setSourceText(d.source_text);
      setSourceType(d.source_type);
      setSourceResourceId(d.source_resource_id);
      setSections(d.sections ?? []);
      setSectionIndex(0);
      setNotice(`Loaded "${d.title}" (${d.sections?.length ?? 0} section(s)).`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (nextTab: StudioTab) => {
    setTab(nextTab); setError(''); setNotice(''); setBadge('');
    if (sourceText.trim().length < 20) { setError('Load or paste at least 20 characters first.'); return; }
    setBusy(true);
    try {
      if (nextTab === 'notes') {
        const d = (await api.post('/ai-notes/study-notes', { source_text: sourceText, language, detail_level: detailLevel })).data.data;
        setNotesOutput(d.result); setQuota(d.quota);
        setBadge(`${d.cached ? 'Cached' : 'Fresh'} · ${d.provider}`);
      } else if (nextTab === 'summary') {
        const d = (await api.post('/ai-notes/summarize', { source_text: sourceText, language, detail_level: detailLevel })).data.data;
        setSummaryOutput(d.result); setQuota(d.quota);
        setBadge(`${d.cached ? 'Cached' : 'Fresh'} · ${d.provider}`);
      } else if (nextTab === 'explain') {
        const current = sections[sectionIndex] ?? { heading: 'Section 1', content: sourceText };
        const d = (await api.post('/ai-notes/explain', {
          section_title: current.heading,
          section_text: current.content,
          section_index: sectionIndex,
          language,
          detail_level: detailLevel,
        })).data.data;
        setExplainOutput(d.result); setQuota(d.quota);
        setBadge(`${current.heading} · ${d.cached ? 'Cached' : 'Fresh'} · ${d.provider}`);
      } else if (nextTab === 'quiz') {
        const d = (await api.post('/ai-notes/quiz', { source_text: sourceText, language, detail_level: detailLevel })).data.data;
        setQuizQuestions(d.questions); setAnswers({}); setSubmitted(false); setQuota(d.quota);
        setBadge(`${d.cached ? 'Cached' : 'Fresh'} · ${d.provider}`);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const currentText = () => {
    if (tab === 'notes') return notesOutput;
    if (tab === 'summary') return summaryOutput;
    if (tab === 'explain') return explainOutput;
    if (tab === 'quiz' && quizQuestions.length > 0) {
      return quizQuestions.map((q, i) =>
        `${i + 1}. ${q.question}\n${q.options.map((o, j) => `  ${String.fromCharCode(65 + j)}. ${o}`).join('\n')}\n  Answer: ${String.fromCharCode(65 + q.answerIndex)}\n  Explanation: ${q.explanation}`).join('\n\n');
    }
    return '';
  };

  const copyResult = async () => {
    const t = currentText();
    if (!t) return;
    await navigator.clipboard.writeText(t);
    setNotice('Copied to clipboard.');
  };

  const saveToMyNotes = async () => {
    const content = currentText();
    if (!content) { setError('Generate output first before saving.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      await api.post('/ai-notes', {
        title: `${title.trim() || 'AI Study Notes'} (${tab})`,
        source_type: sourceType,
        source_resource_id: sourceResourceId,
        content_type: tab === 'explain' ? 'explanation' : tab,
        language,
        detail_level: detailLevel,
        content,
        source_text: sourceText,
      });
      setNotice('Saved private PDF to My notes → AI notes.');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const score = quizQuestions.reduce((acc, q, i) => acc + (answers[i] === q.answerIndex ? 1 : 0), 0);

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="error flex flex-wrap items-center justify-between gap-2">
          <span>{error}</span>
          <button className="btn-outline !py-1 text-xs" disabled={busy} onClick={() => void runAction(tab)}>Retry</button>
        </div>
      )}
      {notice && (
        <p role="status" className="rounded-card bg-bridge-mist px-4 py-2.5 text-sm text-bridge-deep">
          {notice} {notice.includes('My notes') && <Link className="font-semibold underline" to="/my-notes">Open My notes</Link>}
        </p>
      )}

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {([['paste', 'Paste text'], ['upload', 'Upload PDF / .txt'], ['my_note', 'Pick my note']] as const).map(([m, label]) => (
              <button key={m} type="button" onClick={() => setSourceMode(m)}
                className={`rounded-btn px-3 py-1.5 text-sm font-semibold ${sourceMode === m ? 'bg-bridge-deep text-white' : 'border border-blush-border hover:bg-blush-page'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quota && <Chip tone="orchid">{quota.remaining}/{quota.limit} left today</Chip>}
            <select className="input !mt-0 w-32" aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
              <option value="en">English</option>
              <option value="bn">Bangla</option>
            </select>
            <select className="input !mt-0 w-28" aria-label="Detail level" value={detailLevel} onChange={(e) => setDetailLevel(e.target.value as DetailLevel)}>
              <option value="simple">Simple</option>
              <option value="detailed">Detailed</option>
            </select>
          </div>
        </div>

        <input className="input !mt-0" placeholder="Note title (used when saving PDF)" value={title} onChange={(e) => setTitle(e.target.value)} />

        {sourceMode === 'upload' && (
          <div className="flex flex-wrap items-center gap-3 rounded-card border-2 border-dashed border-blush-border bg-blush-page p-4">
            <input type="file" accept=".pdf,.txt,application/pdf,text/plain" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <span className="text-xs text-ink-soft">PDF or .txt · Max 5 MB · Private only</span>
          </div>
        )}

        {sourceMode === 'my_note' && (
          <select className="input !mt-0" value={pickedSourceId} onChange={(e) => setPickedSourceId(e.target.value)}>
            <option value="">Choose one of your uploaded notes (read-only)…</option>
            {mySources.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.approval_status})</option>)}
          </select>
        )}

        {sourceMode === 'paste' && (
          <textarea className="input !mt-0" rows={5} placeholder="Paste lecture notes or textbook text here (min 20 characters)…"
            value={sourceText} onChange={(e) => setSourceText(e.target.value)} />
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button className="btn" disabled={busy} onClick={() => void extractSource()}>
            <Icon name="upload_file" /> {busy ? 'Processing…' : 'Load & split sections'}
          </button>
          {sections.length > 0 && <span className="text-sm text-ink-soft">{sections.length} section(s) ready</span>}
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap gap-2">
          {([
            ['notes', 'auto_awesome', 'Study notes'],
            ['summary', 'summarize', 'Summarize (5–8 pts)'],
            ['explain', 'menu_book', 'Explain part by part'],
            ['quiz', 'quiz', '5-question quiz'],
          ] as const).map(([t, ic, label]) => (
            <button key={t} disabled={busy} onClick={() => void runAction(t)}
              className={tab === t ? 'btn' : aiBtn}>
              <Icon name={ic} /> {label}
            </button>
          ))}
        </div>

        {tab === 'explain' && sections.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-card bg-blush-page p-3">
            <button className="btn-outline !py-1" disabled={sectionIndex === 0} onClick={() => setSectionIndex((i) => Math.max(0, i - 1))}>Previous</button>
            <select className="input !mt-0 max-w-xs" value={sectionIndex} onChange={(e) => setSectionIndex(Number(e.target.value))}>
              {sections.map((s, idx) => <option key={idx} value={idx}>Part {idx + 1}: {s.heading}</option>)}
            </select>
            <button className="btn-outline !py-1" disabled={sectionIndex >= sections.length - 1} onClick={() => setSectionIndex((i) => Math.min(sections.length - 1, i + 1))}>Next</button>
            <button className={aiBtn} disabled={busy} onClick={() => void runAction('explain')}>Explain section</button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-blush-border pt-3">
          <span className="text-xs text-ink-soft">{busy ? 'Generating with Gemini/Groq (30s timeout)…' : badge}</span>
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline !py-1.5 text-sm" disabled={!currentText()} onClick={() => void copyResult()}>
              <Icon name="content_copy" /> Copy
            </button>
            <button className="btn !py-1.5 text-sm" disabled={saving || !currentText()} onClick={() => void saveToMyNotes()}>
              <Icon name="picture_as_pdf" /> {saving ? 'Saving PDF…' : 'Save to My notes'}
            </button>
          </div>
        </div>

        {tab !== 'quiz' ? (
          <pre className="min-h-[10rem] whitespace-pre-wrap rounded-card bg-blush-page/70 p-4 font-sans text-sm leading-relaxed text-ink">
            {tab === 'notes' && (notesOutput || 'Click "Study notes" to turn your source into structured notes with headings, definitions, and key points.')}
            {tab === 'summary' && (summaryOutput || 'Click "Summarize (5–8 pts)" for a quick revision summary.')}
            {tab === 'explain' && (explainOutput || 'Select a section and click "Explain part by part" to get a simple explanation with one example.')}
          </pre>
        ) : (
          <div className="space-y-4">
            {quizQuestions.length === 0 ? (
              <p className="rounded-card bg-blush-page/70 p-4 text-sm text-ink-soft">Click &ldquo;5-question quiz&rdquo; to generate a self-test quiz.</p>
            ) : (
              <>
                {quizQuestions.map((q, qi) => (
                  <div key={qi} className="space-y-2 rounded-card border border-blush-border p-4">
                    <p className="font-semibold">{qi + 1}. {q.question}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oi) => {
                        const chosen = answers[qi] === oi;
                        const right = q.answerIndex === oi;
                        const cls = !submitted
                          ? (chosen ? 'border-bridge bg-bridge-mist' : 'border-blush-border hover:border-bridge')
                          : right ? 'border-emerald-600 bg-emerald-50' : chosen ? 'border-danger bg-danger-mist' : 'border-blush-border opacity-70';
                        return (
                          <button key={oi} disabled={submitted} onClick={() => setAnswers((p) => ({ ...p, [qi]: oi }))}
                            className={`rounded-btn border px-3 py-2 text-left text-sm ${cls}`}>
                            <b>{String.fromCharCode(65 + oi)}.</b> {opt}
                          </button>
                        );
                      })}
                    </div>
                    {submitted && <p className="rounded-card bg-bridge-mist px-3 py-2 text-xs"><b>Explanation:</b> {q.explanation}</p>}
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-3">
                  {!submitted ? (
                    <button className="btn" disabled={Object.keys(answers).length < quizQuestions.length} onClick={() => setSubmitted(true)}>Submit quiz</button>
                  ) : (
                    <>
                      <span className="rounded-card bg-emerald-50 px-4 py-2 font-semibold text-emerald-800" role="status">
                        Score: {score} / {quizQuestions.length}
                      </span>
                      <button className="btn-outline" onClick={() => { setAnswers({}); setSubmitted(false); }}>Retake quiz</button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
