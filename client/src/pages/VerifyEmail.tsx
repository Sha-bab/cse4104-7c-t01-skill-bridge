import { FormEvent, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, errorText } from '../services/api';

export default function VerifyEmail() {
  const [email, setEmail] = useState<string>(useLocation().state?.email ?? '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  const send = async (path: string, body: object, verified = false) => {
    setError(''); setMessage('');
    try {
      setMessage((await api.post(path, body)).data.data.message);
      if (verified) setDone(true);
    } catch (e) { setError(errorText(e)); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send('/auth/verify-email', { email, otp }, true); };

  return (
    <form onSubmit={submit} className="card mx-auto mt-20 w-[min(24rem,92vw)] space-y-4">
      <h1>Verify your email</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {message && <p role="status" className="rounded-card bg-bridge-mist p-3">{message}</p>}
      {done ? <Link className="btn block text-center" to="/login">Sign in</Link> : <>
        <label className="block font-semibold">Email
          <input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block font-semibold">6-digit code
          <input className="input text-center text-2xl tracking-[0.5em]" required inputMode="numeric" autoComplete="one-time-code"
            pattern="\d{6}" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
        </label>
        <button className="btn w-full">Verify email</button>
        <button type="button" className="btn-outline w-full" disabled={!email}
          onClick={() => send('/auth/resend-otp', { email })}>Resend code</button>
      </>}
    </form>
  );
}
