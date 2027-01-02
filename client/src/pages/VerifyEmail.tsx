import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { AuthShell, OtpInput, Stepper } from '../components/auth';

export default function VerifyEmail() {
  const [email, setEmail] = useState<string>(useLocation().state?.email ?? '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [wait, setWait] = useState(30);
  useEffect(() => { if (wait > 0) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);

  const send = async (path: string, body: object, verified = false) => {
    setError(''); setMessage('');
    try { setMessage((await api.post(path, body)).data.data.message); if (verified) setDone(true); else setWait(30); }
    catch (e) { setError(errorText(e)); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send('/auth/verify-email', { email, otp }, true); };

  return (
    <AuthShell>
      <Stepper step={done ? 3 : 2} />
      <form onSubmit={submit} className="card flex flex-col gap-6 !p-6 sm:!p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="bridge-gradient flex h-14 w-14 items-center justify-center rounded-card text-white">
            <span className="material-symbols-outlined !text-3xl" aria-hidden="true">{done ? 'verified' : 'mark_email_read'}</span></span>
          <h1>{done ? 'Email verified' : 'Verify your email'}</h1>
          <p className="text-ink-soft">{done ? 'Next, an admin checks your student or staff ID. Sign in any time to see the status.' : `Enter the 6-digit code we sent to ${email || 'your university email'}.`}</p>
        </div>
        {error && <div role="alert" className="flex items-start gap-3 rounded-card border border-danger bg-danger-mist p-4 text-danger">
          <span className="material-symbols-outlined" aria-hidden="true">error</span><p>{error}</p></div>}
        {message && !done && <p role="status" className="rounded-card bg-bridge-mist p-3">{message}</p>}
        {done ? <Link className="btn block text-center no-underline !text-white" to="/login">Sign in</Link> : <>
          {!email && <label className="block font-semibold">Email<input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></label>}
          <OtpInput value={otp} onChange={setOtp} />
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-ink-soft" aria-live="polite">{wait > 0 ? `Resend available in ${wait}s` : 'Didn’t get it?'}</span>
            <button type="button" className="font-semibold text-bridge-deep underline disabled:opacity-50" disabled={wait > 0 || !email}
              onClick={() => send('/auth/resend-otp', { email })}>Resend code</button></div>
          <button className="btn w-full" disabled={otp.length !== 6}>Verify email</button>
          <Link className="text-center underline" to="/register">Use a different email address</Link>
        </>}
      </form>
    </AuthShell>
  );
}
