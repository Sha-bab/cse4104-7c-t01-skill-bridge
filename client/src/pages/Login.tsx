import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorText } from '../services/api';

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
    <form onSubmit={submit} className="card mx-auto mt-20 w-[min(24rem,92vw)] space-y-4">
      <h1>{admin ? 'Admin sign in' : 'Welcome back'}</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <label className="block font-semibold">{admin ? 'Admin email' : 'Email or student ID'}
        <input name="id" className="input" required autoComplete="username" />
      </label>
      <label className="block font-semibold">Password
        <input name="password" type="password" className="input" required autoComplete="current-password" />
      </label>
      <button className="btn w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      {!admin && <p className="flex justify-between text-bridge-deep underline">
        <Link to="/register">Create account</Link><Link to="/verify-email">Verify email</Link>
      </p>}
    </form>
  );
}
