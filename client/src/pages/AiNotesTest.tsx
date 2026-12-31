import { FormEvent, useCallback, useEffect, useState } from 'react'
import axios from 'axios'

type Language = 'en' | 'bn'
type DetailLevel = 'simple' | 'detailed'
type SourceMode = 'upload' | 'paste' | 'my_note'
type ActiveTab = 'notes' | 'summary' | 'explain' | 'quiz'

interface Section {
  heading: string
  content: string
}

interface QuizQuestion {
  question: string
  options: string[]
  answerIndex: number
  explanation: string
}

interface MySourceNote {
  id: string
  title: string
  approval_status: string
  created_at: string
}

interface SavedAiNote {
  _id?: string
  id?: string
  title: string
  content_type: string
  language: Language
  detail_level: DetailLevel
  file_size: number
  created_at: string
}

interface Quota {
  day: string
  used: number
  limit: number
  remaining: number
}

const API_BASE = '/api/v1'

function getErr(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: { message?: string }; message?: string }
      | undefined
    return (
      data?.error?.message ||
      data?.message ||
      err.message ||
      'Request failed. Please retry.'
    )
  }
  return err instanceof Error ? err.message : 'Something went wrong.'
}

export default function AiNotesTest() {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem('sb_ai_test_token') || '',
  )
  const [userName, setUserName] = useState<string>(
    () => localStorage.getItem('sb_ai_test_user') || '',
  )
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  // Preferences
  const [language, setLanguage] = useState<Language>('en')
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('simple')

  // Source input
  const [sourceMode, setSourceMode] = useState<SourceMode>('paste')
  const [title, setTitle] = useState('DBMS Study Notes')
  const [sourceText, setSourceText] = useState('')
  const [sourceType, setSourceType] = useState<'pdf' | 'txt' | 'paste' | 'my_note'>('paste')
  const [sourceResourceId, setSourceResourceId] = useState<string | undefined>()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [mySources, setMySources] = useState<MySourceNote[]>([])
  const [pickedSourceId, setPickedSourceId] = useState('')
  const [sections, setSections] = useState<Section[]>([])
  const [sectionIndex, setSectionIndex] = useState(0)

  // Results
  const [activeTab, setActiveTab] = useState<ActiveTab>('notes')
  const [notesOutput, setNotesOutput] = useState('')
  const [summaryOutput, setSummaryOutput] = useState('')
  const [explainOutput, setExplainOutput] = useState('')
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([])
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [metaBadge, setMetaBadge] = useState('')

  // Status
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [quota, setQuota] = useState<Quota | null>(null)
  const [savedNotes, setSavedNotes] = useState<SavedAiNote[]>([])

  const headers = token ? { Authorization: `Bearer ${token}` } : {}

  const loadAccountData = useCallback(async () => {
    if (!token) return
    const authHeaders = { Authorization: `Bearer ${token}` }
    const [qRes, sRes, nRes] = await Promise.allSettled([
      axios.get(`${API_BASE}/ai-notes/quota`, { headers: authHeaders }),
      axios.get(`${API_BASE}/ai-notes/my-sources`, { headers: authHeaders }),
      axios.get(`${API_BASE}/ai-notes`, { headers: authHeaders }),
    ])
    if (qRes.status === 'fulfilled') setQuota(qRes.value.data.data)
    if (sRes.status === 'fulfilled') setMySources(sRes.value.data.data)
    if (nRes.status === 'fulfilled') setSavedNotes(nRes.value.data.data)
  }, [token])

  useEffect(() => {
    void loadAccountData()
  }, [loadAccountData])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, {
        identifier,
        password,
      })
      const accessToken = res.data.data.access_token as string
      const name = res.data.data.user?.name || identifier
      localStorage.setItem('sb_ai_test_token', accessToken)
      localStorage.setItem('sb_ai_test_user', name)
      setToken(accessToken)
      setUserName(name)
      setPassword('')
    } catch (err) {
      setAuthError(getErr(err))
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('sb_ai_test_token')
    localStorage.removeItem('sb_ai_test_user')
    setToken('')
    setUserName('')
    setSavedNotes([])
    setMySources([])
    setQuota(null)
  }

  const handleExtract = async () => {
    setError('')
    setNotice('')
    setLoading(true)
    try {
      let res
      if (sourceMode === 'upload') {
        if (!selectedFile) {
          throw new Error('Please choose a PDF or .txt file (max 5 MB).')
        }
        if (selectedFile.size > 5 * 1024 * 1024) {
          throw new Error('File must be 5 MB or smaller.')
        }
        const form = new FormData()
        form.append('file', selectedFile)
        if (title.trim()) form.append('title', title.trim())
        res = await axios.post(`${API_BASE}/ai-notes/extract`, form, {
          headers,
        })
      } else if (sourceMode === 'my_note') {
        if (!pickedSourceId) {
          throw new Error('Please select one of your uploaded notes.')
        }
        res = await axios.post(
          `${API_BASE}/ai-notes/extract`,
          { source_resource_id: pickedSourceId },
          { headers },
        )
      } else {
        if (sourceText.trim().length < 20) {
          throw new Error('Paste at least 20 characters of study material.')
        }
        res = await axios.post(
          `${API_BASE}/ai-notes/extract`,
          { source_text: sourceText, title: title.trim() || 'Pasted Notes' },
          { headers },
        )
      }

      const data = res.data.data
      setTitle(data.title)
      setSourceText(data.source_text)
      setSourceType(data.source_type)
      setSourceResourceId(data.source_resource_id)
      setSections(data.sections || [])
      setSectionIndex(0)
      setNotice(
        `Loaded "${data.title}" (${data.char_count} chars, ${data.sections?.length ?? 0} sections).`,
      )
    } catch (err) {
      setError(getErr(err))
    } finally {
      setLoading(false)
    }
  }

  const runAction = async (tab: ActiveTab) => {
    setActiveTab(tab)
    setError('')
    setNotice('')
    setMetaBadge('')

    if (sourceText.trim().length < 20) {
      setError('Load or paste at least 20 characters of study material first.')
      return
    }

    setLoading(true)
    try {
      if (tab === 'notes') {
        const res = await axios.post(
          `${API_BASE}/ai-notes/study-notes`,
          { source_text: sourceText, language, detail_level: detailLevel },
          { headers },
        )
        setNotesOutput(res.data.data.result)
        setQuota(res.data.data.quota)
        setMetaBadge(
          `${res.data.data.cached ? 'Cached' : 'Fresh'} · ${res.data.data.provider} (${res.data.data.model})`,
        )
      } else if (tab === 'summary') {
        const res = await axios.post(
          `${API_BASE}/ai-notes/summarize`,
          { source_text: sourceText, language, detail_level: detailLevel },
          { headers },
        )
        setSummaryOutput(res.data.data.result)
        setQuota(res.data.data.quota)
        setMetaBadge(
          `${res.data.data.cached ? 'Cached' : 'Fresh'} · ${res.data.data.provider} (${res.data.data.model})`,
        )
      } else if (tab === 'explain') {
        const current = sections[sectionIndex] ?? {
          heading: 'Section 1',
          content: sourceText,
        }
        const res = await axios.post(
          `${API_BASE}/ai-notes/explain`,
          {
            section_title: current.heading,
            section_text: current.content,
            section_index: sectionIndex,
            language,
            detail_level: detailLevel,
          },
          { headers },
        )
        setExplainOutput(res.data.data.result)
        setQuota(res.data.data.quota)
        setMetaBadge(
          `${current.heading} · ${res.data.data.cached ? 'Cached' : 'Fresh'} · ${res.data.data.provider}`,
        )
      } else if (tab === 'quiz') {
        const res = await axios.post(
          `${API_BASE}/ai-notes/quiz`,
          { source_text: sourceText, language, detail_level: detailLevel },
          { headers },
        )
        setQuizQuestions(res.data.data.questions)
        setSelectedAnswers({})
        setQuizSubmitted(false)
        setQuota(res.data.data.quota)
        setMetaBadge(
          `${res.data.data.cached ? 'Cached' : 'Fresh'} · ${res.data.data.provider} (${res.data.data.model})`,
        )
      }
    } catch (err) {
      setError(getErr(err))
    } finally {
      setLoading(false)
    }
  }

  const getCurrentCopyText = (): string => {
    if (activeTab === 'notes') return notesOutput
    if (activeTab === 'summary') return summaryOutput
    if (activeTab === 'explain') return explainOutput
    if (activeTab === 'quiz' && quizQuestions.length > 0) {
      return quizQuestions
        .map(
          (q, i) =>
            `${i + 1}. ${q.question}\n${q.options
              .map((o, j) => `   ${String.fromCharCode(65 + j)}. ${o}`)
              .join('\n')}\n   Answer: ${String.fromCharCode(65 + q.answerIndex)}\n   Explanation: ${q.explanation}`,
        )
        .join('\n\n')
    }
    return ''
  }

  const handleCopy = async () => {
    const text = getCurrentCopyText()
    if (!text) return
    await navigator.clipboard.writeText(text)
    setNotice('Copied to clipboard.')
  }

  const handleSavePdf = async () => {
    const content = getCurrentCopyText()
    if (!content) {
      setError('Generate study notes, summary, explanation, or quiz first.')
      return
    }
    setError('')
    setNotice('')
    setSaving(true)
    try {
      await axios.post(
        `${API_BASE}/ai-notes`,
        {
          title: `${title.trim() || 'AI Study Notes'} (${activeTab})`,
          source_type: sourceType,
          source_resource_id: sourceResourceId,
          content_type: activeTab === 'explain' ? 'explanation' : activeTab,
          language,
          detail_level: detailLevel,
          content,
          source_text: sourceText,
        },
        { headers },
      )
      setNotice('Saved private PDF to "My AI notes" below.')
      await loadAccountData()
    } catch (err) {
      setError(getErr(err))
    } finally {
      setSaving(false)
    }
  }

  const handleOpenOrDownload = async (
    noteId: string,
    mode: 'inline' | 'attachment',
  ) => {
    setError('')
    try {
      const res = await axios.get(`${API_BASE}/ai-notes/${noteId}/link`, {
        params: { mode },
        headers,
      })
      const url = res.data.data.url as string
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(getErr(err))
    }
  }

  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm('Delete this private AI note PDF permanently?')) return
    setError('')
    try {
      await axios.delete(`${API_BASE}/ai-notes/${noteId}`, { headers })
      setNotice('AI note deleted.')
      await loadAccountData()
    } catch (err) {
      setError(getErr(err))
    }
  }

  const quizScore = quizQuestions.reduce(
    (acc, q, idx) => acc + (selectedAnswers[idx] === q.answerIndex ? 1 : 0),
    0,
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Skill Bridge · AI Study Assistant
            </h1>
            <p className="text-xs text-slate-500">
              Gemini 3.1 Flash Lite (primary) · Groq fallback · Private GridFS PDFs
            </p>
          </div>
          {token && (
            <div className="flex items-center gap-3">
              {quota && (
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                  Daily AI quota: {quota.used}/{quota.limit} ({quota.remaining} left)
                </span>
              )}
              <span className="text-sm text-slate-600">{userName}</span>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {!token ? (
          <form
            onSubmit={handleLogin}
            className="mx-auto max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold">Sign in to test AI Notes</h2>
            <p className="text-xs text-slate-500">
              Use a verified student or faculty account from MongoDB Atlas.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Email or Student ID
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="student@uni.edu or 11230321377"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {authError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {authLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : (
          <>
            {error && (
              <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>{error}</span>
                <button
                  onClick={() => void runAction(activeTab)}
                  disabled={loading}
                  className="ml-4 rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Retry
                </button>
              </div>
            )}
            {notice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                {notice}
              </div>
            )}

            {/* Source Input */}
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  {(
                    [
                      ['paste', 'Paste text'],
                      ['upload', 'Upload PDF / .txt'],
                      ['my_note', 'Pick my note'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSourceMode(mode)}
                      className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                        sourceMode === mode
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5"
                    aria-label="Language"
                  >
                    <option value="en">English</option>
                    <option value="bn">Bangla (বাংলা)</option>
                  </select>
                  <select
                    value={detailLevel}
                    onChange={(e) =>
                      setDetailLevel(e.target.value as DetailLevel)
                    }
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5"
                    aria-label="Explanation detail"
                  >
                    <option value="simple">Simple</option>
                    <option value="detailed">Detailed</option>
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note title (used when saving PDF)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />

              {sourceMode === 'upload' && (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    onChange={(e) =>
                      setSelectedFile(e.target.files?.[0] ?? null)
                    }
                    className="text-sm"
                  />
                  <span className="text-xs text-slate-500">
                    PDF or .txt · Max 5 MB
                  </span>
                </div>
              )}

              {sourceMode === 'my_note' && (
                <select
                  value={pickedSourceId}
                  onChange={(e) => setPickedSourceId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select one of your uploaded notes...</option>
                  {mySources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.approval_status})
                    </option>
                  ))}
                </select>
              )}

              {sourceMode === 'paste' && (
                <textarea
                  rows={6}
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Paste your lecture notes or textbook section here (min 20 characters)..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleExtract()}
                  disabled={loading}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Load & Split Sections'}
                </button>
                {sections.length > 0 && (
                  <span className="text-xs text-slate-500">
                    Ready: {sections.length} section(s) extracted
                  </span>
                )}
              </div>
            </section>

            {/* AI Action Tabs */}
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runAction('notes')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    activeTab === 'notes'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  1. Generate Study Notes
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runAction('summary')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    activeTab === 'summary'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  2. Summarize (5–8 pts)
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runAction('explain')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    activeTab === 'explain'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  3. Explain Part by Part
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runAction('quiz')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    activeTab === 'quiz'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  4. 5-Question Quiz
                </button>
              </div>

              {activeTab === 'explain' && sections.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm">
                  <button
                    type="button"
                    disabled={sectionIndex === 0}
                    onClick={() => setSectionIndex((i) => Math.max(0, i - 1))}
                    className="rounded border px-2.5 py-1 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <select
                    value={sectionIndex}
                    onChange={(e) => setSectionIndex(Number(e.target.value))}
                    className="rounded border border-slate-300 px-2 py-1"
                  >
                    {sections.map((s, idx) => (
                      <option key={idx} value={idx}>
                        Section {idx + 1}: {s.heading}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={sectionIndex >= sections.length - 1}
                    onClick={() =>
                      setSectionIndex((i) =>
                        Math.min(sections.length - 1, i + 1),
                      )
                    }
                    className="rounded border px-2.5 py-1 disabled:opacity-40"
                  >
                    Next
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void runAction('explain')}
                    className="rounded bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700"
                  >
                    Explain this section
                  </button>
                </div>
              )}

              {/* Output toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  {loading ? 'Generating response (30s timeout)...' : metaBadge}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    disabled={!getCurrentCopyText()}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSavePdf()}
                    disabled={saving || !getCurrentCopyText()}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    {saving ? 'Saving PDF...' : 'Save to My notes (PDF)'}
                  </button>
                </div>
              </div>

              {/* Result panel */}
              {activeTab !== 'quiz' ? (
                <pre className="min-h-[140px] whitespace-pre-wrap rounded-lg bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800">
                  {activeTab === 'notes' &&
                    (notesOutput || 'Click "Generate Study Notes" to begin.')}
                  {activeTab === 'summary' &&
                    (summaryOutput || 'Click "Summarize (5–8 pts)" to begin.')}
                  {activeTab === 'explain' &&
                    (explainOutput ||
                      'Pick a section and click "Explain Part by Part".')}
                </pre>
              ) : (
                <div className="space-y-4">
                  {quizQuestions.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                      Click "5-Question Quiz" to generate a quiz.
                    </p>
                  ) : (
                    <>
                      {quizQuestions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className="space-y-2 rounded-lg border border-slate-200 p-4"
                        >
                          <p className="font-medium text-slate-900">
                            {qIdx + 1}. {q.question}
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {q.options.map((opt, optIdx) => {
                              const chosen = selectedAnswers[qIdx] === optIdx
                              const isCorrect = q.answerIndex === optIdx
                              let style = 'border-slate-200 hover:bg-slate-50'
                              if (quizSubmitted) {
                                if (isCorrect)
                                  style =
                                    'border-emerald-500 bg-emerald-50 text-emerald-900'
                                else if (chosen)
                                  style =
                                    'border-red-400 bg-red-50 text-red-900'
                              } else if (chosen) {
                                style =
                                  'border-indigo-500 bg-indigo-50 text-indigo-900'
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() =>
                                    setSelectedAnswers((prev) => ({
                                      ...prev,
                                      [qIdx]: optIdx,
                                    }))
                                  }
                                  className={`rounded-lg border px-3 py-2 text-left text-sm ${style}`}
                                >
                                  <b>{String.fromCharCode(65 + optIdx)}.</b>{' '}
                                  {opt}
                                </button>
                              )
                            })}
                          </div>
                          {quizSubmitted && (
                            <p className="text-xs text-slate-600">
                              <b>Explanation:</b> {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}

                      <div className="flex flex-wrap items-center gap-3">
                        {!quizSubmitted ? (
                          <button
                            type="button"
                            onClick={() => setQuizSubmitted(true)}
                            disabled={
                              Object.keys(selectedAnswers).length <
                              quizQuestions.length
                            }
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                          >
                            Submit Quiz
                          </button>
                        ) : (
                          <>
                            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                              Score: {quizScore} / {quizQuestions.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAnswers({})
                                setQuizSubmitted(false)
                              }}
                              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
                            >
                              Retake Quiz
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            {/* Private "My notes -> AI notes" section */}
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  My notes · Private AI notes
                </h2>
                <span className="text-xs text-slate-500">
                  Private only · Expiring download links
                </span>
              </div>
              {savedNotes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No saved AI PDFs yet. Generate any output above and click
                  &ldquo;Save to My notes (PDF)&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {savedNotes.map((note) => {
                    const id = note.id ?? note._id ?? ''
                    return (
                      <li
                        key={id}
                        className="flex flex-wrap items-center justify-between gap-2 py-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {note.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {note.content_type} · {note.language.toUpperCase()}{' '}
                            · {note.detail_level} ·{' '}
                            {(note.file_size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void handleOpenOrDownload(id, 'inline')
                            }
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleOpenOrDownload(id, 'attachment')
                            }
                            className="rounded border border-indigo-300 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                          >
                            Download
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteNote(id)}
                            className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
