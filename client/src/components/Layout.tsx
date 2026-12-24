import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/Realtime';
import Logo from './Logo';

const student = [['/', 'Home', 'home'], ['/notes', 'Notes', 'menu_book'], ['/notes/upload', 'Upload', 'upload_file'], ['/my-notes', 'My notes', 'folder'],
  ['/ai', 'AI assistant', 'auto_awesome'], ['/skills', 'Skill exchange', 'handshake'], ['/chat', 'Chat', 'chat'], ['/profile', 'Profile', 'person']];
const admin = [['/admin', 'Dashboard', 'dashboard'], ['/admin/verifications', 'Verifications', 'verified_user'], ['/admin/notes', 'Note approvals', 'fact_check'],
  ['/admin/users', 'Users', 'group'], ['/admin/courses', 'Courses', 'school']];

export default function Layout({ admin: isAdmin = false }: { admin?: boolean }) {
  const { user, loading, logout } = useAuth();
  const { pathname } = useLocation();
  const { unread, toast } = useRealtime();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user || (user.role === 'admin') !== isAdmin)
    return <Navigate to={isAdmin ? '/admin/login' : '/welcome'} replace />;
  const studentOnly = ['/skills', '/chat'];
  if (!isAdmin && user.verification_status !== 'verified' && !['/', '/profile', '/notifications'].includes(pathname)) return <Navigate to="/" replace />;
  // Skill exchange and chat are student-only on the backend; faculty would only get 403s.
  if (!isAdmin && user.role === 'faculty' && studentOnly.some((r) => pathname.startsWith(r))) return <Navigate to="/" replace />;
  const links = isAdmin ? admin : student.filter(([to]) => user.role === 'student' || !studentOnly.includes(to));
  const item = ([to, label, icon]: string[], bar = false) => (
    <NavLink key={to} to={to} end className={({ isActive }) => bar
      ? `flex min-w-[4.5rem] flex-col items-center gap-0.5 px-2 py-2 text-xs font-semibold no-underline ${isActive ? '!text-bridge-deep' : '!text-ink-soft'}`
      : `flex items-center gap-3 rounded-btn px-3 py-2.5 font-semibold no-underline transition-colors ${isAdmin
        ? isActive ? 'bg-white/20 !text-white' : '!text-white/80 hover:bg-white/10'
        : isActive ? 'bg-bridge-mist !text-bridge-deep' : '!text-ink-soft hover:bg-white'}`}>
      <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>{label}</NavLink>);
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <aside aria-label="Sidebar" className={`hidden border-r border-blush-border p-4 lg:block ${isAdmin ? 'bg-bridge-darkest' : 'bg-blush'}`}>
        <div className="mb-6 px-1"><Logo to={isAdmin ? '/admin' : '/'} light={isAdmin} />{isAdmin && <p className="mt-1 text-xs text-white/70">Admin panel</p>}</div>
        <nav aria-label="Main" className="space-y-1.5">{links.map((l) => item(l))}</nav>
      </aside>
      <div>
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-blush-border bg-white px-4 sm:px-6">
          <span className="lg:hidden"><Logo to={isAdmin ? '/admin' : '/'} /></span><span className="hidden lg:block" />
          <div className="flex items-center gap-2">
            {!isAdmin && <NavLink to="/notifications" className="btn-outline relative !px-3" aria-label={`Notifications, ${unread} unread`}>
              <span className="material-symbols-outlined" aria-hidden="true">notifications</span>
              {unread > 0 && <span className="absolute -right-1 -top-1 rounded-full border-2 border-white bg-bridge-deep px-1.5 text-xs font-semibold !text-white">{unread}</span>}</NavLink>}
            <span className="hidden font-semibold sm:inline">{user.name}</span>
            <button className="btn-outline" onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 pb-24 sm:p-6 lg:pb-6"><Outlet /></main>
      </div>
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-10 flex overflow-x-auto border-t border-blush-border bg-white lg:hidden">{links.map((l) => item(l, true))}</nav>
      {toast && <p role="status" className="fixed bottom-20 right-4 z-20 rounded-card bg-bridge-darkest px-4 py-3 text-white shadow-lg lg:bottom-4">{toast}</p>}
    </div>
  );
}
