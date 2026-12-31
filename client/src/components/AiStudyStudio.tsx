import { DragEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { Chip, Icon } from '../components/ui';

type Language = 'en' | 'bn';
type DetailLevel = 'simple' | 'detailed';
type SourceMode = 'paste' | 'upload' | 'my_note';
type StudioTab = 'notes' | 'summary' | 'explain' | 'quiz';

interface Section { heading: string; content: string; }
interface QuizQuestion { question: string; options: string[]; answerIndex: number; explanation: string; }
interface MySourceNote { id: string; kind?: 'resource' | 'ai_note'; title: string; approval_status: string; }
interface Quota { day: string; used: number; limit: number; remaining: number; }

const SAMPLE_NOTE = `# Database Normalization

Normalization is the process of organizing data in a relational database to reduce redundancy and improve data integrity. It divides large tables into smaller, well-structured tables and defines relationships between them.

## First Normal Form (1NF)
A table is in 1NF if every column holds atomic (indivisible) values and there are no repeating groups. Each row must be uniquely identifiable by a primary key.

## Second Normal Form (2NF)
A table is in 2NF if it is in 1NF and every non-key attribute is fully functionally dependent on the entire primary key. This eliminates partial dependency, which occurs in tables with composite primary keys.

## Third Normal Form (3NF)
A table is in 3NF if it is in 2NF and there are no transitive dependencies. In other words, non-key attributes must depend directly on the primary key, not on another non-key attribute.`;

const LOADING_TIPS: Record<StudioTab, string[]> = {
  notes: ['Structuring headings and definitions…', 'Extracting key exam points…', 'Formatting clean study notes…'],
  summary: ['Distilling the core ideas…', 'Crafting 5–8 crisp bullet points…', 'Almost ready…'],
  explain: ['Breaking down this section simply…', 'Thinking of a clear real-world example…', 'Polishing the explanation…'],
  quiz: ['Designing 5 smart MCQs…', 'Checking tricky distractors…', 'Validating quiz JSON…'],
};

const ACTION_CARDS: { id: StudioTab; icon: string; title: string; desc: string }[] = [
  { id: 'notes', icon: 'auto_awesome', title: 'Study notes', desc: 'Headings, definitions & key points' },
  { id: 'summary', icon: 'summarize', title: 'Quick summary', desc: '5–8 high-yield bullet points' },
  { id: 'explain', icon: 'menu_book', title: 'Part by part', desc: 'One section + simple example' },
  { id: 'quiz', icon: 'quiz', title: 'Quiz challenge', desc: '5 MCQs with score & streak' },
];

/** Renders inline **bold** and `code` cleanly without unsafe HTML injection. */
function renderInline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return <strong key={i} className="font-semibold text-ink">{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return <code key={i} className="rounded bg-orchid-mist px-1.5 py-0.5 text-xs font-medium text-orchid-deep">{tok.slice(1, -1)}</code>;
    }
    return <span key={i}>{tok}</span>;
  });
}

/** Formats AI markdown-like text into clean, readable study cards. */
function StudyMarkdown({ text, mode }: { text: string; mode: 'notes' | 'summary' | 'explain' }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');

  if (mode === 'summary') {
    const bullets = lines
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
      .map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, ''));

    return (
      <ol className="space-y-2.5">
        {bullets.map((b, idx) => (
          <li key={idx} className="flex items-start gap-3 rounded-card border border-blush-border bg-blush-page/60 p-3.5 transition hover:border-bridge/60 hover:bg-white">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bridge-mist text-xs font-bold text-bridge-deep">
              {idx + 1}
            </span>
            <p className="flex-1 text-sm leading-relaxed text-ink">{renderInline(b)}</p>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-ink">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="pt-2 text-base font-semibold text-orchid-deep">
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="border-b border-blush-border pb-1.5 pt-3 text-lg font-semibold text-bridge-darkest">
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={idx} className="pt-2 text-xl font-bold text-ink">
              {renderInline(line.slice(2))}
            </h2>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bridge" />
              <p className="flex-1">{renderInline(line.replace(/^[-*•]\s+/, ''))}</p>
            </div>
          );
        }
        if (/^(example|উদাহরণ)\s*[:：]/i.test(line)) {
          return (
            <div key={idx} className="rounded-card border border-orchid/40 bg-orchid-mist/70 p-3.5 text-ink">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-orchid-deep">
                <Icon name="lightbulb" className="!text-base" /> Example
              </p>
              <p>{renderInline(line.replace(/^(example|উদাহরণ)\s*[:：]\s*/i, ''))}</p>
            </div>
          );
        }
        if (/^\d+[.)]\s+/.test(line)) {
          const num = line.match(/^(\d+)/)?.[1];
          const body = line.replace(/^\d+[.)]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blush text-[11px] font-bold text-ink">{num}</span>
              <p className="flex-1">{renderInline(body)}</p>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

/** Interactive, game-like 5-question quiz experience. */
function InteractiveQuiz({
  questions,
  onRetakeNew,
  reloading,
}: {
  questions: QuizQuestion[];
  onRetakeNew: () => void;
  reloading: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [showReview, setShowReview] = useState(false);
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const answeredCount = Object.keys(picked).length;
  const finished = answeredCount === questions.length;
  const score = questions.reduce((acc, q, i) => acc + (picked[i] === q.answerIndex ? 1 : 0), 0);
  const pct = Math.round((score / questions.length) * 100);

  // Best consecutive streak of correct answers
  const streak = useMemo(() => {
    let cur = 0;
    let best = 0;
    questions.forEach((q, i) => {
      if (picked[i] === undefined) return;
      if (picked[i] === q.answerIndex) {
        cur += 1;
        best = Math.max(best, cur);
      } else {
        cur = 0;
      }
    });
    return best;
  }, [questions, picked]);

  const current = questions[idx];
  const choice = picked[idx];

  const reset = () => {
    setPicked({});
    setIdx(0);
    setShowReview(false);
  };

  if (showReview) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-blush-border bg-gradient-to-r from-bridge-mist to-orchid-mist p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-bridge-deep">Quiz complete</p>
            <h3 className="text-2xl font-bold text-ink">
              {score} / {questions.length} ({pct}%)
            </h3>
            <p className="text-sm text-ink-soft">
              {score === 5 ? 'Perfect score! You nailed every question.' : score >= 4 ? 'Awesome job! Just a tiny review left.' : score >= 3 ? 'Solid effort! Review the explanations below.' : 'Good warm-up! Re-read the notes and try again.'}
              {streak >= 2 && ` · Best streak: ${streak} in a row`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={reset}>Retake quiz</button>
            <button className="btn" disabled={reloading} onClick={onRetakeNew}>
              <Icon name="refresh" /> New quiz
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {questions.map((q, qi) => {
            const ok = picked[qi] === q.answerIndex;
            return (
              <div key={qi} className={`rounded-card border p-4 ${ok ? 'border-emerald-300 bg-emerald-50/50' : 'border-danger/40 bg-danger-mist/40'}`}>
                <p className="font-semibold text-ink">
                  {qi + 1}. {q.question}
                </p>
                <p className="mt-1.5 text-sm">
                  <span className="font-semibold">Your answer:</span> {String.fromCharCode(65 + picked[qi])}. {q.options[picked[qi]]}{' '}
                  {ok ? <span className="font-semibold text-emerald-700">✓ Correct</span> : <span className="font-semibold text-danger">✗ Incorrect</span>}
                </p>
                {!ok && (
                  <p className="mt-0.5 text-sm text-emerald-800">
                    <span className="font-semibold">Correct answer:</span> {String.fromCharCode(65 + q.answerIndex)}. {q.options[q.answerIndex]}
                  </p>
                )}
                <p className="mt-2 rounded-btn bg-white/80 px-3 py-2 text-xs text-ink-soft">
                  <b className="text-ink">Why:</b> {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (!current) return null;

  const modeSwitch = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex rounded-btn bg-blush-page p-1" role="group" aria-label="Study mode">
        <button
          type="button"
          onClick={() => { setFlashcardMode(false); setFlipped(false); }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
            !flashcardMode ? 'bg-white text-bridge-deep shadow-sm' : 'text-ink-soft hover:text-ink'
          }`}
        >
          <Icon name="quiz" className="!text-sm" /> Quiz mode
        </button>
        <button
          type="button"
          onClick={() => { setFlashcardMode(true); setFlipped(false); }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
            flashcardMode ? 'bg-white text-orchid-deep shadow-sm' : 'text-ink-soft hover:text-ink'
          }`}
        >
          <Icon name="style" className="!text-sm" /> Flashcards
        </button>
      </div>
      <span className="text-xs text-ink-soft">No extra AI quota used</span>
    </div>
  );

  if (flashcardMode) {
    return (
      <div className="space-y-4">
        {modeSwitch}
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className={`flex min-h-[14rem] w-full flex-col items-center justify-center gap-3 rounded-card border-2 p-6 text-center shadow-sm transition ${
            flipped
              ? 'border-bridge bg-gradient-to-br from-bridge-mist to-white'
              : 'border-orchid/60 bg-gradient-to-br from-orchid-mist to-white hover:border-orchid-deep'
          }`}
          aria-label={flipped ? 'Show question' : 'Flip card to reveal answer'}
        >
          <Chip tone={flipped ? 'bridge' : 'orchid'}>
            {flipped ? `Answer · Card ${idx + 1}/${questions.length}` : `Question · Card ${idx + 1}/${questions.length}`}
          </Chip>
          {!flipped ? (
            <p className="max-w-xl text-lg font-semibold leading-snug text-ink">{current.question}</p>
          ) : (
            <div className="max-w-xl space-y-2">
              <p className="text-lg font-bold text-bridge-darkest">
                {String.fromCharCode(65 + current.answerIndex)}. {current.options[current.answerIndex]}
              </p>
              <p className="text-sm text-ink-soft">{current.explanation}</p>
            </div>
          )}
          <span className="text-xs text-ink-soft">Click card to {flipped ? 'see question' : 'reveal answer'}</span>
        </button>
        <div className="flex items-center justify-between">
          <button className="btn-outline" disabled={idx === 0} onClick={() => { setIdx((i) => i - 1); setFlipped(false); }}>
            Previous
          </button>
          <span className="text-xs font-semibold text-ink-soft">{idx + 1} / {questions.length}</span>
          <button className="btn" disabled={idx === questions.length - 1} onClick={() => { setIdx((i) => i + 1); setFlipped(false); }}>
            Next card
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {modeSwitch}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-ink-soft">
          <span>Question {idx + 1} of {questions.length}</span>
          <div className="flex items-center gap-3">
            {streak >= 2 && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">Streak: {streak}</span>}
            <span>Score: {score} / {answeredCount}</span>
          </div>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-blush">
          <div
            className="bridge-gradient h-full transition-all duration-300"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
        <div className="flex gap-1.5">
          {questions.map((q, qi) => {
            const ans = picked[qi];
            const dotCls =
              ans === undefined
                ? qi === idx ? 'bg-bridge-deep text-white' : 'bg-blush text-ink-soft'
                : ans === q.answerIndex ? 'bg-emerald-600 text-white' : 'bg-danger text-white';
            return (
              <button
                key={qi}
                type="button"
                onClick={() => setIdx(qi)}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${dotCls}`}
                aria-label={`Jump to question ${qi + 1}`}
              >
                {qi + 1}
              </button>
            );
          })}
        </div>
      </div>

      <fieldset className="space-y-3 rounded-card border border-blush-border bg-white p-5 shadow-sm">
        <legend className="px-1 text-lg font-semibold leading-snug text-ink">{current.question}</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {current.options.map((opt, oi) => {
            const isRight = oi === current.answerIndex;
            const isPicked = oi === choice;
            const cls =
              choice === undefined
                ? 'border-blush-border bg-blush-page/40 hover:border-bridge hover:bg-bridge-mist/50'
                : isRight
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                  : isPicked
                    ? 'border-danger bg-danger-mist text-danger'
                    : 'border-blush-border opacity-60';
            return (
              <button
                key={oi}
                type="button"
                disabled={choice !== undefined}
                onClick={() => setPicked((prev) => ({ ...prev, [idx]: oi }))}
                className={`flex items-center gap-3 rounded-btn border p-3.5 text-left text-sm transition ${cls}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold shadow-sm">
                  {String.fromCharCode(65 + oi)}
                </span>
                <span className="flex-1">{opt}</span>
                {choice !== undefined && isRight && <Icon name="check_circle" className="text-emerald-700" />}
                {choice !== undefined && isPicked && !isRight && <Icon name="cancel" className="text-danger" />}
              </button>
            );
          })}
        </div>

        {choice !== undefined && (
          <div className={`rounded-card p-3.5 text-sm ${choice === current.answerIndex ? 'bg-emerald-50 text-emerald-900' : 'bg-bridge-mist text-ink'}`}>
            <b>{choice === current.answerIndex ? 'Correct! ' : 'Not quite — '}</b>
            {current.explanation}
          </div>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn-outline" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>
          Previous
        </button>
        <div className="flex gap-2">
          {finished ? (
            <button className="btn" onClick={() => setShowReview(true)}>
              See results ({score}/{questions.length})
            </button>
          ) : (
            <button
              className="btn"
              disabled={choice === undefined || idx === questions.length - 1}
              onClick={() => setIdx((i) => i + 1)}
            >
              Next question
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AiStudyStudio() {
  const [language, setLanguage] = useState<Language>('en');
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('simple');
  const [sourceMode, setSourceMode] = useState<SourceMode>('paste');
  const [title, setTitle] = useState('Study Notes');
  const [sourceText, setSourceText] = useState('');
  const [sourceType, setSourceType] = useState<'pdf' | 'txt' | 'paste' | 'my_note'>('paste');
  const [sourceResourceId, setSourceResourceId] = useState<string | undefined>();
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [mySources, setMySources] = useState<MySourceNote[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [sourcesError, setSourcesError] = useState('');
  const [pickedSourceId, setPickedSourceId] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [showSourcePreview, setShowSourcePreview] = useState(false);

  const [tab, setTab] = useState<StudioTab>('notes');
  const [notesOutput, setNotesOutput] = useState('');
  const [summaryOutput, setSummaryOutput] = useState('');
  const [explainBySection, setExplainBySection] = useState<Record<string, string>>({});
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizSeed, setQuizSeed] = useState(0);

  const [quota, setQuota] = useState<Quota | null>(null);
  const [badge, setBadge] = useState('');
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastPreparedTextRef = useRef<string>('');

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const loadSources = useCallback(() => {
    setSourcesLoading(true);
    setSourcesError('');
    api.get('/ai-notes/my-sources')
      .then((r) => setMySources(r.data.data ?? []))
      .catch((e) => setSourcesError(errorText(e)))
      .finally(() => setSourcesLoading(false));
  }, []);

  const loadMeta = useCallback(() => {
    api.get('/ai-notes/quota').then((r) => setQuota(r.data.data)).catch(() => {});
    loadSources();
  }, [loadSources]);

  useEffect(() => { loadMeta(); }, [loadMeta]);

  useEffect(() => {
    if (!busy) return;
    setTipIndex(0);
    const id = window.setInterval(() => setTipIndex((i) => (i + 1) % 3), 2400);
    return () => window.clearInterval(id);
  }, [busy, tab]);

  const explainKey = `${language}:${detailLevel}:${sectionIndex}`;
  const currentExplainOutput = explainBySection[explainKey] ?? '';
  const wordCount = useMemo(
    () => (sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0),
    [sourceText],
  );

  const useSampleNote = () => {
    setSourceMode('paste');
    setTitle('Database Normalization');
    setSourceText(SAMPLE_NOTE);
    setSourceType('paste');
    setSourceResourceId(undefined);
    setSections([
      { heading: 'Database Normalization', content: SAMPLE_NOTE.split('## ')[0].trim() },
      { heading: 'First Normal Form (1NF)', content: 'A table is in 1NF if every column holds atomic (indivisible) values and there are no repeating groups. Each row must be uniquely identifiable by a primary key.' },
      { heading: 'Second Normal Form (2NF)', content: 'A table is in 2NF if it is in 1NF and every non-key attribute is fully functionally dependent on the entire primary key. This eliminates partial dependency.' },
      { heading: 'Third Normal Form (3NF)', content: 'A table is in 3NF if it is in 2NF and there are no transitive dependencies. Non-key attributes must depend directly on the primary key.' },
    ]);
    setSectionIndex(0);
    setExplainBySection({});
    lastPreparedTextRef.current = SAMPLE_NOTE.trim();
    setError('');
    setNotice('Sample note loaded! Click any AI study tool below to try it.');
  };

  const applyExtracted = (d: {
    title: string;
    source_text: string;
    source_type: 'pdf' | 'txt' | 'paste' | 'my_note';
    source_resource_id?: string;
    sections?: Section[];
  }) => {
    setTitle(d.title);
    setSourceText(d.source_text);
    setSourceType(d.source_type);
    setSourceResourceId(d.source_resource_id);
    setSections(d.sections ?? []);
    setSectionIndex(0);
    setExplainBySection({});
    lastPreparedTextRef.current = d.source_text.trim();
  };

  const extractUploadedFile = async (selected: File) => {
    setError(''); setNotice(''); setSavedSuccess(false);
    if (selected.size > 5 * 1024 * 1024) {
      setError('File must be 5 MB or less.');
      return;
    }
    setFile(selected);
    const defaultTitle = selected.name.replace(/\.(pdf|txt)$/i, '');
    setTitle(defaultTitle);
    setPreparing(true);
    try {
      const form = new FormData();
      form.append('file', selected);
      if (defaultTitle) form.append('title', defaultTitle);
      const res = await api.post('/ai-notes/extract', form);
      applyExtracted(res.data.data);
    } catch (e) {
      setFile(null);
      setError(errorText(e));
    } finally {
      setPreparing(false);
    }
  };

  const extractMyNote = async (val: string) => {
    setPickedSourceId(val);
    if (!val) return;
    const picked = mySources.find((s) => `${s.kind ?? 'resource'}:${s.id}` === val);
    if (!picked) return;
    setError(''); setNotice(''); setSavedSuccess(false);
    setTitle(picked.title);
    setPreparing(true);
    try {
      const payload =
        picked.kind === 'ai_note'
          ? { source_ai_note_id: picked.id }
          : { source_resource_id: picked.id };
      const res = await api.post('/ai-notes/extract', payload);
      applyExtracted(res.data.data);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPreparing(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    void extractUploadedFile(dropped);
  };

  const runAction = async (nextTab: StudioTab, forceExplainIdx?: number) => {
    const idxToUse = forceExplainIdx ?? sectionIndex;
    setTab(nextTab); setError(''); setNotice(''); setBadge(''); setSavedSuccess(false);
    if (sourceText.trim().length < 20) {
      setError('Add study material first — paste notes, upload a PDF/.txt, or click "Try sample note".');
      return;
    }
    setBusy(true);
    try {
      let activeText = sourceText;
      let activeSections = sections;

      // Auto-split pasted text seamlessly on first use (no extra button required)
      if (sourceMode === 'paste' && (lastPreparedTextRef.current !== sourceText.trim() || sections.length === 0)) {
        const extracted = (await api.post('/ai-notes/extract', {
          source_text: sourceText,
          title: title.trim() || 'Pasted Notes',
        })).data.data;
        applyExtracted(extracted);
        activeText = extracted.source_text;
        activeSections = extracted.sections ?? [];
      }

      if (nextTab === 'notes') {
        const d = (await api.post('/ai-notes/study-notes', { source_text: activeText, language, detail_level: detailLevel })).data.data;
        setNotesOutput(d.result); setQuota(d.quota);
        setBadge(`${d.cached ? 'Instant (cached)' : 'Freshly generated'} · ${d.provider}`);
      } else if (nextTab === 'summary') {
        const d = (await api.post('/ai-notes/summarize', { source_text: activeText, language, detail_level: detailLevel })).data.data;
        setSummaryOutput(d.result); setQuota(d.quota);
        setBadge(`${d.cached ? 'Instant (cached)' : 'Freshly generated'} · ${d.provider}`);
      } else if (nextTab === 'explain') {
        const current = activeSections[idxToUse] ?? { heading: 'Section 1', content: activeText };
        const d = (await api.post('/ai-notes/explain', {
          section_title: current.heading,
          section_text: current.content,
          section_index: idxToUse,
          language,
          detail_level: detailLevel,
        })).data.data;
        setExplainBySection((prev) => ({ ...prev, [`${language}:${detailLevel}:${idxToUse}`]: d.result }));
        setQuota(d.quota);
        setBadge(`${current.heading} · ${d.cached ? 'Cached' : 'Fresh'} · ${d.provider}`);
      } else if (nextTab === 'quiz') {
        const d = (await api.post('/ai-notes/quiz', { source_text: activeText, language, detail_level: detailLevel })).data.data;
        setQuizQuestions(d.questions);
        setQuizSeed((s) => s + 1);
        setQuota(d.quota);
        setBadge(`${d.cached ? 'Instant (cached)' : 'Freshly generated'} · ${d.provider}`);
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
    if (tab === 'explain') return currentExplainOutput;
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
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Read-aloud is not supported in this browser.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = currentText().replace(/[#*`]/g, '');
    if (!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'bn' ? 'bn-BD' : 'en-US';
    utterance.rate = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const saveToMyNotes = async () => {
    const content = currentText();
    if (!content) { setError('Generate output first before saving a PDF.'); return; }
    setSaving(true); setError(''); setSavedSuccess(false);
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
      setSavedSuccess(true);
      setNotice('Saved private PDF to My notes → AI notes.');
      loadSources();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const hasResult = Boolean(currentText());

  return (
    <div className="space-y-5">
      {/* Alerts */}
      {error && (
        <div role="alert" className="error flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2"><Icon name="error" /> {error}</span>
          <button className="btn-outline !py-1 text-xs" disabled={busy} onClick={() => void runAction(tab)}>
            <Icon name="refresh" className="!text-base" /> Retry
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-bridge/30 bg-bridge-mist px-4 py-2.5 text-sm text-bridge-deep">
          <span>{notice}</span>
          {savedSuccess && (
            <Link className="font-semibold underline" to="/my-notes">Open My notes →</Link>
          )}
        </div>
      )}

      {/* Step 1: Source Card */}
      {!focusMode && <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-bridge-deep text-xs font-bold text-white">1</span>
            <h2 className="text-base font-semibold text-ink">Choose your study material</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quota && (
              <Chip tone={quota.remaining <= 5 ? 'orchid' : 'bridge'}>
                {quota.remaining}/{quota.limit} left today
              </Chip>
            )}
            <button type="button" onClick={useSampleNote} className="rounded-btn border border-orchid/50 bg-orchid-mist px-3 py-1.5 text-xs font-semibold text-orchid-deep transition hover:bg-orchid hover:text-ink">
              Try sample note
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Source mode tabs */}
          <div className="inline-flex rounded-btn bg-blush-page p-1">
            {([['paste', 'edit_note', 'Paste'], ['upload', 'upload_file', 'PDF / .txt'], ['my_note', 'folder', 'My notes']] as const).map(([m, ic, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => { setSourceMode(m); if (m === 'my_note') loadSources(); }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  sourceMode === m ? 'bg-white text-bridge-deep shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <Icon name={ic} className="!text-base" /> {label}
              </button>
            ))}
          </div>

          {/* Segmented toggles for Language & Detail */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-btn bg-blush-page p-1" role="group" aria-label="Language">
              {([['en', 'EN'], ['bn', 'বাংলা']] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setLanguage(val)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    language === val ? 'bg-bridge-deep text-white' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-btn bg-blush-page p-1" role="group" aria-label="Detail level">
              {([['simple', 'Simple'], ['detailed', 'Detailed']] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDetailLevel(val)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    detailLevel === val ? 'bg-orchid-deep text-white' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <input
          className="input !mt-0"
          placeholder="Title for your study notes (used when saving PDF)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {sourceMode === 'upload' && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => !preparing && fileInputRef.current?.click()}
            className={`cursor-pointer rounded-card border-2 border-dashed p-5 text-center transition ${
              dragActive
                ? 'border-bridge bg-bridge-mist'
                : file && !preparing && sections.length > 0
                  ? 'border-emerald-300 bg-emerald-50/40 hover:border-emerald-400'
                  : 'border-blush-border bg-blush-page/70 hover:border-bridge/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                if (picked) void extractUploadedFile(picked);
                e.target.value = '';
              }}
            />
            {preparing ? (
              <div className="flex flex-col items-center gap-1.5 py-1">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-bridge-mist border-t-bridge-deep" />
                <p className="text-sm font-semibold text-bridge-deep">Reading {file?.name ?? 'file'}…</p>
                <p className="text-xs text-ink-soft">Extracting text automatically</p>
              </div>
            ) : file && sections.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-emerald-100 text-emerald-700">
                    <Icon name="check_circle" />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">{file.name}</p>
                    <p className="text-xs text-ink-soft">
                      {(file.size / 1024).toFixed(1)} KB · {wordCount.toLocaleString()} words · {sections.length} section{sections.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <span className="rounded-btn border border-blush-border bg-white px-3 py-1.5 text-xs font-semibold text-bridge-deep">
                  Replace file
                </span>
              </div>
            ) : (
              <>
                <Icon name="cloud_upload" className="!text-4xl text-bridge-deep" />
                <p className="mt-2 font-semibold text-ink">Drop a PDF or .txt here, or click to browse</p>
                <p className="mt-0.5 text-xs text-ink-soft">Max 5 MB · Automatically ready for AI · 100% private</p>
              </>
            )}
          </div>
        )}

        {sourceMode === 'my_note' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="input !mt-0 flex-1"
                value={pickedSourceId}
                disabled={sourcesLoading || preparing || mySources.length === 0}
                onChange={(e) => void extractMyNote(e.target.value)}
              >
                <option value="">
                  {sourcesLoading
                    ? 'Loading your notes…'
                    : mySources.length === 0
                      ? 'No uploaded notes or saved AI notes yet'
                      : 'Choose one of your notes (read-only)…'}
                </option>
                {mySources.some((s) => s.kind !== 'ai_note') && (
                  <optgroup label="My uploaded notes">
                    {mySources
                      .filter((s) => s.kind !== 'ai_note')
                      .map((s) => (
                        <option key={`res:${s.id}`} value={`resource:${s.id}`}>
                          {s.title} ({s.approval_status})
                        </option>
                      ))}
                  </optgroup>
                )}
                {mySources.some((s) => s.kind === 'ai_note') && (
                  <optgroup label="My saved AI notes">
                    {mySources
                      .filter((s) => s.kind === 'ai_note')
                      .map((s) => (
                        <option key={`ai:${s.id}`} value={`ai_note:${s.id}`}>
                          {s.title} ({s.approval_status})
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                className="btn-outline !py-2 text-xs"
                disabled={sourcesLoading}
                onClick={loadSources}
                title="Refresh my notes list"
              >
                <Icon name="refresh" className="!text-base" />
              </button>
            </div>
            {preparing && (
              <p className="flex items-center gap-2 text-xs font-medium text-bridge-deep">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-bridge-mist border-t-bridge-deep" />
                Loading note…
              </p>
            )}
            {!preparing && pickedSourceId && sections.length > 0 && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Icon name="check_circle" className="!text-sm" />
                Ready · {wordCount.toLocaleString()} words · {sections.length} section{sections.length === 1 ? '' : 's'}
              </p>
            )}
            {sourcesError && <p className="text-xs text-danger">{sourcesError}</p>}
            {!sourcesLoading && mySources.length === 0 && !sourcesError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-blush-border bg-blush-page/70 px-3.5 py-2.5 text-xs text-ink-soft">
                <span>You haven&rsquo;t uploaded any course notes or saved any AI PDFs yet.</span>
                <div className="flex gap-2">
                  <button type="button" className="font-semibold text-orchid-deep underline" onClick={() => setSourceMode('upload')}>
                    Upload PDF / .txt
                  </button>
                  <Link className="font-semibold text-bridge-deep underline" to="/notes/upload">
                    Upload course note
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {sourceMode === 'paste' && (
          <div className="space-y-1.5">
            <textarea
              className="input !mt-0 leading-relaxed"
              rows={5}
              placeholder="Paste lecture notes, slides text, or a textbook chapter here (min 20 characters)…"
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
            />
            <div className="flex justify-between text-xs text-ink-soft">
              <span>
                {wordCount} word{wordCount === 1 ? '' : 's'}
                {wordCount > 0 && ` · ~${Math.max(1, Math.ceil(wordCount / 200))} min read`}
              </span>
              {sourceText && (
                <button type="button" className="hover:text-danger" onClick={() => { setSourceText(''); setSections([]); }}>
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>}

      {/* Step 2: Action cards */}
      {!focusMode && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ACTION_CARDS.map((card) => {
          const active = tab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              disabled={busy}
              onClick={() => void runAction(card.id)}
              className={`group flex flex-col items-start gap-1.5 rounded-card border p-4 text-left transition disabled:opacity-60 ${
                active
                  ? 'border-bridge bg-gradient-to-br from-bridge-mist to-orchid-mist shadow-sm'
                  : 'border-blush-border bg-white hover:border-bridge/60 hover:shadow-sm'
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-btn transition ${
                active ? 'bridge-gradient text-white' : 'bg-orchid-mist text-orchid-deep group-hover:bg-orchid group-hover:text-ink'
              }`}>
                <Icon name={card.icon} />
              </span>
              <span className="text-sm font-bold text-ink">{card.title}</span>
              <span className="text-xs text-ink-soft">{card.desc}</span>
            </button>
          );
        })}
      </div>}

      {/* Step 3: Output Area */}
      <div className="card space-y-4">
        {/* Part-by-part section pills */}
        {tab === 'explain' && sections.length > 0 && (
          <div className="space-y-2.5 rounded-card bg-blush-page p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                Pick a section to explain
              </p>
              <button
                type="button"
                onClick={() => setShowSourcePreview((v) => !v)}
                className="text-xs font-semibold text-bridge-deep hover:underline"
              >
                {showSourcePreview ? 'Hide original text' : 'Peek original text'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sections.map((s, i) => {
                const explored = Boolean(explainBySection[`${language}:${detailLevel}:${i}`]);
                const isCur = i === sectionIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setSectionIndex(i);
                      if (!explored) void runAction('explain', i);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      isCur
                        ? 'border-bridge bg-bridge-deep text-white'
                        : explored
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                          : 'border-blush-border bg-white text-ink hover:border-bridge'
                    }`}
                  >
                    {explored && <Icon name="check" className="!text-sm" />}
                    {i + 1}. {s.heading}
                  </button>
                );
              })}
            </div>
            {showSourcePreview && sections[sectionIndex] && (
              <p className="rounded-btn border border-blush-border bg-white p-3 text-xs leading-relaxed text-ink-soft">
                {sections[sectionIndex].content}
              </p>
            )}
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blush-border pb-3">
          <div className="flex items-center gap-2 text-xs text-ink-soft">
            <span className="font-semibold text-ink">
              {ACTION_CARDS.find((c) => c.id === tab)?.title}
            </span>
            {badge && !busy && <Chip>{badge}</Chip>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-outline inline-flex items-center gap-1.5 !py-1.5 text-xs"
              disabled={!hasResult}
              onClick={toggleSpeak}
              title={speaking ? 'Stop reading' : 'Read aloud'}
            >
              <Icon name={speaking ? 'stop_circle' : 'volume_up'} className="!text-base" />
              {speaking ? 'Stop' : 'Listen'}
            </button>
            <button
              type="button"
              className="btn-outline inline-flex items-center gap-1.5 !py-1.5 text-xs"
              disabled={!hasResult}
              onClick={() => void copyResult()}
            >
              <Icon name={copied ? 'check' : 'content_copy'} className="!text-base" />
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              type="button"
              className="btn-outline inline-flex items-center gap-1.5 !py-1.5 text-xs"
              onClick={() => setFocusMode((v) => !v)}
              title="Toggle distraction-free reading view"
            >
              <Icon name={focusMode ? 'close_fullscreen' : 'open_in_full'} className="!text-base" />
              {focusMode ? 'Show inputs' : 'Focus'}
            </button>
            <button
              type="button"
              className="btn inline-flex items-center gap-1.5 !py-1.5 text-xs"
              disabled={saving || !hasResult}
              onClick={() => void saveToMyNotes()}
            >
              <Icon name="picture_as_pdf" className="!text-base" />
              {saving ? 'Saving PDF…' : 'Save to My notes'}
            </button>
          </div>
        </div>

        {/* Loading skeleton */}
        {busy ? (
          <div className="space-y-3 py-4" role="status" aria-live="polite">
            <div className="flex items-center gap-2 text-sm font-semibold text-orchid-deep">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-orchid-deep" />
              {LOADING_TIPS[tab][tipIndex]}
            </div>
            <div className="space-y-2 animate-pulse">
              <div className="h-4 w-2/3 rounded bg-blush" />
              <div className="h-3.5 w-full rounded bg-blush/80" />
              <div className="h-3.5 w-5/6 rounded bg-blush/80" />
              <div className="h-3.5 w-3/4 rounded bg-blush/60" />
            </div>
          </div>
        ) : tab === 'quiz' ? (
          quizQuestions.length === 0 ? (
            <div className="rounded-card bg-blush-page/60 py-10 text-center">
              <Icon name="quiz" className="!text-4xl text-orchid-deep" />
              <p className="mt-2 font-semibold text-ink">Ready to test yourself?</p>
              <p className="mt-1 text-xs text-ink-soft">Click &ldquo;Quiz challenge&rdquo; above to generate 5 MCQs with explanations and score tracking.</p>
            </div>
          ) : (
            <InteractiveQuiz
              key={quizSeed}
              questions={quizQuestions}
              onRetakeNew={() => void runAction('quiz')}
              reloading={busy}
            />
          )
        ) : !hasResult ? (
          <div className="rounded-card bg-blush-page/60 py-10 text-center">
            <Icon name="auto_awesome" className="!text-4xl text-orchid-deep" />
            <p className="mt-2 font-semibold text-ink">Your study output will appear here</p>
            <p className="mt-1 text-xs text-ink-soft">Add your notes above (or click &ldquo;Try sample note&rdquo;), then pick any tool.</p>
          </div>
        ) : (
          <StudyMarkdown
            text={tab === 'notes' ? notesOutput : tab === 'summary' ? summaryOutput : currentExplainOutput}
            mode={tab}
          />
        )}
      </div>
    </div>
  );
}
