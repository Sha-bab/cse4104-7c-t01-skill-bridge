import { ClipboardEvent, KeyboardEvent, ReactNode, useRef, useState } from 'react';
import Logo from './Logo';

export function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const w = wide ? 'max-w-lg' : 'max-w-md';
  return (
    <div className="min-h-screen px-4 py-6">
      <header className={`mx-auto mb-6 flex w-full justify-center ${w}`}><Logo /></header>
      <main className={`mx-auto w-full ${w}`}>{children}</main>
    </div>
  );
}

export function Stepper({ step }: { step: 1 | 2 | 3 }) {
  const names = ['Details', 'Verify email', 'ID check'];
  return (
    <ol aria-label="Registration progress" className="mb-4 flex items-center justify-between gap-2">
      {names.map((n, i) => (
        <li key={n} aria-current={step === i + 1 ? 'step' : undefined} className="flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${i + 1 <= step ? 'bg-bridge-deep text-white' : 'bg-blush text-ink-soft'}`}>
            {i + 1 < step ? '✓' : i + 1}</span>
          <span className={`text-xs font-semibold ${i + 1 === step ? 'text-ink' : 'text-ink-soft'}`}>{n}</span>
        </li>))}
    </ol>
  );
}

export function PasswordField({ name = 'password', label = 'Password', ...rest }: { name?: string; label?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <label className="block font-semibold">{label}
      <span className="relative block">
        <input name={name} type={show ? 'text' : 'password'} className="input pr-20" required {...rest} />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-btn px-2 py-1 text-xs font-semibold text-bridge-deep hover:bg-bridge-mist">{show ? 'Hide' : 'Show'}</button>
      </span>
    </label>
  );
}

export function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');
  const set = (i: number, d: string) => { const a = [...digits]; a[i] = d; onChange(a.join('')); };
  const key = (i: number, e: KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };
  const paste = (e: ClipboardEvent) => {
    const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 5)]?.focus(); }
  };
  return (
    <div role="group" aria-label="6-digit code" className="flex justify-center gap-2.5" onPaste={paste}>
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" maxLength={1} aria-label={`Digit ${i + 1}`}
          autoComplete={i === 0 ? 'one-time-code' : 'off'} onKeyDown={(e) => key(i, e)}
          onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); set(i, v.slice(-1)); if (v && i < 5) refs.current[i + 1]?.focus(); }}
          className="h-12 w-12 rounded-btn border border-blush-border bg-blush-page text-center text-2xl font-semibold tabular-nums focus:border-bridge focus:bg-white focus:outline-none focus:ring-4 focus:ring-bridge/20" />
      ))}
    </div>
  );
}
