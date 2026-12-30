import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorText } from '../services/api';
import { AuthShell, PasswordField } from '../components/auth';

export default function Login({ admin = false }: { admin?: boolean }) {
  const { login } = useAuth();
  const go = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try {
      await login(admin ? '/auth/admin/login' : '/auth/login', String(f.get('id')), String(f.get('password')));
      go(admin ? '/admin' : '/');
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  };
  return (
    <AuthShell>
      <div className="mb-6 space-y-1.5 text-center">
        {admin && <span className="bridge-gradient mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-card text-white"><span className="material-symbols-outlined !text-3xl" aria-hidden="true">admin_panel_settings</span></span>}
        <h1>{admin ? 'Admin panel' : 'Welcome back'}</h1>
        <p className="text-ink-soft">{admin ? 'Skill Bridge moderation. Sign in with your administrator credentials.' : 'Sign in to your notes, AI assistant and skill exchange.'}</p>
      </div>
      <form onSubmit={submit} className="card flex flex-col gap-5">
        {error && <div role="alert" className="flex items-start gap-3 rounded-card border border-danger bg-danger-mist p-4 text-danger">
          <span className="material-symbols-outlined" aria-hidden="true">error</span><p>{error}</p></div>}
        <label className="block font-semibold">{admin ? 'Admin email' : 'Email or student ID'}
          <input name="id" className="input" required autoComplete="username" /></label>
        <PasswordField autoComplete="current-password" />
        <button className="btn w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      {!admin && <p className="mt-5 text-center">New to Skill Bridge? <Link className="font-semibold underline" to="/register">Register</Link>
        <span className="mx-2 text-ink-soft">·</span><Link className="underline" to="/verify-email">Verify email</Link></p>}
    </AuthShell>
  );
}
