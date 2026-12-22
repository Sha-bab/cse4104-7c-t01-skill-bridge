import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const student = [['/', 'Home'], ['/notes', 'Notes'], ['/notes/upload', 'Upload'], ['/my-notes', 'My notes'], ['/ai', 'AI assistant'], ['/skills', 'Skill exchange']];
const admin = [['/admin', 'Verifications'], ['/admin/notes', 'Note approvals']];

export default function Layout({ admin: isAdmin = false }: { admin?: boolean }) {
  const { user, loading, logout } = useAuth();
  const { pathname } = useLocation();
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
        <button className="btn-outline" onClick={logout}>Log out</button>
      </header>
      <main className="mx-auto max-w-6xl p-6"><Outlet /></main>
    </>
  );
}
