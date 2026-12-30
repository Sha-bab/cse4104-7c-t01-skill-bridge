import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { AuthShell, PasswordField, Stepper } from '../components/auth';

type Dept = { _id: string; department_name: string };

export default function Register() {
  const go = useNavigate();
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [depts, setDepts] = useState<Dept[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/departments').then((r) => setDepts(r.data.data)).catch((e) => setError(errorText(e))); }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, v]) => v !== ''));
    setBusy(true); setError('');
    try { await api.post(`/auth/register/${role}`, body); go('/verify-email', { state: { email: body.email } }); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  };
  const field = (name: string, label: string, required = true, type = 'text') => (
    <label key={name} className="block font-semibold">{label}<input name={name} type={type} required={required} className="input" /></label>);

  return (
    <AuthShell wide>
      <Stepper step={1} />
      <div className="mb-5 space-y-1.5 text-center"><h1>Create your campus account</h1>
        <p className="text-ink-soft">Use your university email. An admin checks your ID before you get full access.</p></div>
      <form key={role} onSubmit={submit} className="card flex flex-col gap-5">
        <div role="group" aria-label="Account type" className="grid grid-cols-2 gap-1.5 rounded-btn border border-blush-border bg-blush-page p-1">
          {(['student', 'faculty'] as const).map((r) => (
            <button type="button" key={r} onClick={() => setRole(r)} aria-pressed={role === r}
              className={`min-h-[44px] rounded-md border font-semibold capitalize ${role === r ? 'border-blush-border bg-white text-bridge-deep' : 'border-transparent text-ink-soft hover:text-ink'}`}>{r}</button>))}
        </div>
        {error && <div role="alert" className="flex items-start gap-3 rounded-card border border-danger bg-danger-mist p-4 text-danger">
          <span className="material-symbols-outlined" aria-hidden="true">error</span><p>{error}</p></div>}
        {field('name', 'Full name')}
        {field('email', 'University email', true, 'email')}
        {field('institutional_id', role === 'student' ? 'Student ID' : 'Employee ID (optional)', role === 'student')}
        <PasswordField label="Password (8 or more characters)" autoComplete="new-password" minLength={8} maxLength={72} />
        <label className="block font-semibold">Department
          <select name="department_id" required className="input"><option value="">Choose a department</option>
            {depts.map((d) => <option key={d._id} value={d._id}>{d.department_name}</option>)}</select></label>
        {role === 'student'
          ? <div className="grid grid-cols-2 gap-3">{field('semester', 'Semester')}{field('section', 'Section (optional)', false)}</div>
          : <>{field('expertise', 'Expertise (optional)', false)}{field('achievements', 'Achievements (optional)', false)}</>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="mt-5 text-center">Already registered? <Link className="font-semibold underline" to="/login">Log in</Link></p>
    </AuthShell>
  );
}
