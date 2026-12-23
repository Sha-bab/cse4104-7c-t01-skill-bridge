import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

const features = [
  ['menu_book', 'Notes library', 'Course notes sorted by course, teacher, semester and section. Every note is reviewed by an admin first.'],
  ['auto_awesome', 'Cited AI assistant', 'Ask questions about a note and see exactly where the answer came from. Private uploads stay visible only to you.'],
  ['handshake', 'Peer skill exchange', 'Post a request, pick a volunteer mentor, and meet online or on campus.'],
  ['verified_user', 'Verified campus', 'Everyone confirms a university email and ID. Personal details stay private.'],
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between p-4 sm:p-6">
        <Logo to="/welcome" />
        <nav aria-label="Account" className="flex gap-2">
          <Link className="btn-outline no-underline" to="/login">Log in</Link>
          <Link className="btn no-underline !text-white" to="/register">Register</Link></nav>
      </header>
      <main className="mx-auto max-w-6xl space-y-12 px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-8 pt-6 lg:grid-cols-2">
          <div className="space-y-5">
            <p className="inline-block rounded-full bg-bridge-mist px-3 py-1 text-xs font-semibold text-bridge-deep">University study commons</p>
            <h1 className="text-balance text-3xl font-bold leading-tight sm:text-5xl">Course notes, cited AI, and peer mentors in one place</h1>
            <p className="text-base text-ink-soft">Stop digging through scattered group chats before midterms. Find notes for your exact course, ask questions with sources, and learn a skill from a senior.</p>
            <Link className="btn inline-block no-underline !text-white" to="/register">Register with campus email</Link>
          </div>
          <div className="bridge-gradient rounded-[24px] p-6 text-white sm:p-8">
            <p className="font-semibold">Why students use it</p>
            <ul className="mt-3 space-y-3">
              <li>✓ Only approved notes appear in the library</li>
              <li>✓ AI answers say "not found" instead of guessing</li>
              <li>✓ Mentors are rated by the students they taught</li></ul>
          </div>
        </section>
        <section aria-label="Features" className="grid gap-4 sm:grid-cols-2">
          {features.map(([icon, title, text]) => (
            <div key={title} className="card space-y-2">
              <span className={`material-symbols-outlined rounded-btn p-2 ${icon === 'auto_awesome' ? 'bg-orchid-mist text-orchid-deep' : 'bg-bridge-mist text-bridge-deep'}`} aria-hidden="true">{icon}</span>
              <h2 className="text-lg font-semibold">{title}</h2><p className="text-ink-soft">{text}</p></div>))}
        </section>
      </main>
      <footer className="border-t border-blush-border p-6 text-center text-ink-soft">© 2026 Skill Bridge. Built for university communities.</footer>
    </div>
  );
}
