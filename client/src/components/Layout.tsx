import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ admin = false }: { admin?: boolean }) {
  const { user, loading, logout } = useAuth();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user || (user.role === 'admin') !== admin)
    return <Navigate to={admin ? '/admin/login' : '/login'} replace />;
  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-blush-border bg-white px-6">
        <b className="text-lg">Skill Bridge{admin && ' Admin'}</b>
        <button className="btn-outline" onClick={logout}>Log out</button>
      </header>
      <main className="mx-auto max-w-6xl p-6"><Outlet /></main>
    </>
  );
}
