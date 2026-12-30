import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { Chip, Icon } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const nav = [['#notes', 'Notes library'], ['#ai', 'AI assistant'], ['#skills', 'Skill exchange'], ['#verified', 'Verified community']];
const Sample = () => <span className="rounded-full bg-blush px-2 py-0.5 text-xs font-semibold text-ink-soft">Example</span>;

export default function Landing() {
  const { user } = useAuth();
  const dash = user?.role === 'admin' ? '/admin' : '/';
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-blush-border bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo to="/welcome" />
          <nav aria-label="Sections" className="hidden items-center gap-6 md:flex">
            {nav.map(([h, l]) => <a key={h} href={h} className="font-semibold !text-ink-soft no-underline hover:!text-ink">{l}</a>)}</nav>
          {user ? (
            <div className="flex gap-2"><Link className="btn no-underline !text-white" to={dash}>Dashboard</Link></div>
          ) : (
            <div className="flex gap-2"><Link className="btn-outline no-underline" to="/login">Log in</Link>
              <Link className="btn no-underline !text-white" to="/register">Register</Link></div>
          )}
        </div>
      </header>
      <main>
        <section className="border-b border-blush-border bg-white px-4 py-12 md:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <Chip>University study commons</Chip>
              <h1 className="text-balance text-4xl font-bold leading-tight sm:text-5xl">Course notes, cited AI, and peer mentors in one place</h1>
              <p className="text-base text-ink-soft">Stop digging through scattered group chats before midterms. Browse admin-approved notes by course, teacher, semester and section, ask questions with sources, and learn from senior peers.</p>
              {user ? (
                <div className="flex flex-wrap gap-3"><Link className="btn no-underline !text-white" to={dash}>Go to dashboard</Link></div>
              ) : (
                <div className="flex flex-wrap gap-3"><Link className="btn no-underline !text-white" to="/register">Register with campus email</Link>
                  <Link className="btn-outline no-underline" to="/login">I already have an account</Link></div>
              )}
            </div>
            <div className="space-y-4" aria-label="Example of the app">
              <div className="card space-y-2"><div className="flex items-center justify-between"><Chip>CSE 2101</Chip><Sample /></div>
                <p className="flex items-center gap-1 font-semibold text-emerald-700"><Icon name="check_circle" /> Approved</p>
                <h2 className="text-lg font-semibold">Trees, Heaps &amp; Graph Traversal Notes</h2></div>
              <div className="card space-y-2 !bg-orchid-mist"><div className="flex items-center justify-between"><p className="flex items-center gap-2 font-semibold text-orchid-deep"><Icon name="auto_awesome" /> Cited AI answer</p><Sample /></div>
                <p>The answer appears with a source chip showing which part of the note it came from.</p></div>
              <div className="card flex items-center gap-3"><span className="bridge-gradient flex h-10 w-10 items-center justify-center rounded-full text-white"><Icon name="handshake" /></span>
                <p className="flex-1 font-semibold">Peer mentor ready</p><Sample /></div>
            </div>
          </div>
        </section>

        <section id="notes" className="px-4 py-14"><div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-3xl font-semibold">Notes you can trust</h2>
            <p className="text-ink-soft">Course-organized lecture notes with a clear review status. Only approved notes appear in the library.</p></div>
            <Link className="font-semibold underline" to="/register">Browse all courses →</Link></div>
          <div className="grid gap-6 md:grid-cols-3">
            {[['Filter your way', 'Course code, teacher, department, semester and section.', 'filter_alt'], ['Reviewed by admins', 'Every upload waits for approval, with a reason if it is rejected.', 'fact_check'], ['Rated by students', 'Leave a 1 to 5 star review so the best notes rise to the top.', 'star']].map(([t, d, i]) => (
              <div key={t} className="card space-y-2"><span className="inline-block rounded-btn bg-bridge-mist p-2 text-bridge-deep"><Icon name={i} /></span><h3 className="text-lg font-semibold">{t}</h3><p className="text-ink-soft">{d}</p></div>))}</div>
        </div></section>

        <section id="ai" className="border-y border-blush-border bg-white px-4 py-14"><div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2">
          <div className="space-y-4"><Chip tone="orchid">AI assistant</Chip><h2 className="text-3xl font-semibold">Cited answers, summaries, and practice quizzes</h2>
            <p className="text-ink-soft">Every response links back to the source note, and private uploads stay visible only to you. If the note doesn't cover your question, the AI says so instead of guessing.</p>
            <p className="text-xs text-ink-soft">Suggestions only; not guaranteed exam content.</p></div>
          <div className="space-y-3 rounded-card bg-blush-page p-5" aria-label="Example conversation"><Sample />
            <p className="ml-auto w-fit max-w-sm rounded-card rounded-br-sm bg-bridge-deep px-4 py-3 text-white">Where does the note explain this topic?</p>
            <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orchid"><Icon name="auto_awesome" className="!text-base" /></span>
              <div className="space-y-2 rounded-card rounded-tl-sm border border-blush-border bg-white px-4 py-3"><p>An answer from your note appears here, followed by its sources.</p><Chip>Source: your note</Chip></div></div></div>
        </div></section>

        <section id="skills" className="px-4 py-14"><div className="mx-auto max-w-6xl space-y-6">
          <div><h2 className="text-3xl font-semibold">Swap skills with verified peers</h2>
            <p className="text-ink-soft">Post a public request, pick a volunteer mentor, and meet online with a link or on campus.</p></div>
          <ol className="grid gap-6 md:grid-cols-4">
            {[['Post a request', 'edit_note'], ['Volunteers respond', 'diversity_3'], ['Choose a mentor', 'how_to_reg'], ['Meet and review', 'rate_review']].map(([t, i], n) => (
              <li key={t} className="card space-y-2"><span className="text-xs font-semibold text-ink-soft">Step {n + 1}</span><Icon name={i} className="block !text-3xl text-bridge-deep" /><h3 className="font-semibold">{t}</h3></li>))}</ol>
        </div></section>

        <section id="verified" className="border-t border-blush-border bg-white px-4 py-14"><div className="mx-auto max-w-6xl space-y-6 text-center">
          <h2 className="text-3xl font-semibold">A verified campus community</h2>
          <p className="mx-auto max-w-2xl text-ink-soft">Everyone confirms a university email and an institutional ID that an admin checks. Your email and ID are never shown to other students.</p>
          <Link className="btn inline-block no-underline !text-white" to="/register">Register with campus email</Link></div></section>
      </main>
      <footer className="border-t border-blush-border bg-blush px-4 py-10"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <Logo to="/welcome" /><p className="text-ink-soft">© 2026 Skill Bridge. Built for university communities.</p></div></footer>
    </div>
  );
}
