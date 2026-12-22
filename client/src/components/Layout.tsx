import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/Realtime';

const student = [['/', 'Home'], ['/notes', 'Notes'], ['/notes/upload', 'Upload'], ['/my-notes', 'My notes'], ['/ai', 'AI assistant'], ['/skills', 'Skill exchange'], ['/chat', 'Chat']];
const admin = [['/admin', 'Verifications'], ['/admin/notes', 'Note approvals']];

export default function Layout({ admin: isAdmin = false }: { admin?: boolean }) {
  const { user, loading, logout } = useAuth();
  const { pathname } = useLocation();
  const { unread, toast } = useRealtime();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user || (user.role === 'admin') !== isAdmin)
    return <Navigate to={isAdmin ? '/admin/login' : '/login'} replace />;
  if (!isAdmin && user.verification_status !== 'verified' && pathname !== '/') return <Navigate to="/" replace />;
  const links = isAdmin ? admin : student;
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-blush-border bg-white px-6 py-3">
        <b className="text-lg">Skill Bridge{isAdmin && ' Admin'}</b>
        <nav aria-label="Main" className="flex flex-wrap gap-1">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) =>
              `rounded-btn px-3 py-2 font-semibold ${isActive ? 'bg-bridge-mist text-bridge-deep' : 'text-ink-soft hover:bg-blush-page'}`}>{label}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {!isAdmin && <NavLink to="/notifications" className="btn-outline" aria-label={`Notifications, ${unread} unread`}>
            Notifications{unread > 0 && <span className="ml-2 rounded-full bg-bridge-deep px-2 text-xs text-white">{unread}</span>}</NavLink>}
          <button className="btn-outline" onClick={logout}>Log out</button>
        </div>
      </header>
      {toast && <p role="status" className="fixed bottom-4 right-4 z-10 rounded-card bg-bridge-darkest px-4 py-3 text-white shadow-lg">{toast}</p>}
      <main className="mx-auto max-w-6xl p-6"><Outlet /></main>
    </>
  );
}
