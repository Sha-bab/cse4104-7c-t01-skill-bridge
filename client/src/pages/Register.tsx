import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText } from '../services/api';

type Dept = { _id: string; department_name: string };

export default function Register() {
  const go = useNavigate();
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [depts, setDepts] = useState<Dept[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.get('/departments').then((r) => setDepts(r.data.data)).catch((e) => setError(errorText(e)));
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Drop empty optional fields so server validation does not see ""
    const body = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, v]) => v !== ''));
    setBusy(true); setError('');
    try {
      await api.post(`/auth/register/${role}`, body);
      go('/verify-email', { state: { email: body.email } });
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  };

  const field = (name: string, label: string, required = true, type = 'text') => (
    <label key={name} className="block font-semibold">{label}
      <input name={name} type={type} required={required} className="input"
        {...(type === 'password' ? { minLength: 8, maxLength: 72 } : {})} />
    </label>
  );

  return (
    <form key={role} onSubmit={submit} className="card mx-auto my-10 w-[min(28rem,92vw)] space-y-4">
      <h1>Create your account</h1>
      <div className="flex gap-2">
        {(['student', 'faculty'] as const).map((r) => (
          <button type="button" key={r} onClick={() => setRole(r)} aria-pressed={role === r}
            className={role === r ? 'btn capitalize' : 'btn-outline capitalize'}>{r}</button>
        ))}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {field('name', 'Full name')}
      {field('email', 'University email', true, 'email')}
      {field('institutional_id', role === 'student' ? 'Student ID' : 'Employee ID (optional)', role === 'student')}
      {field('password', 'Password (8 or more characters)', true, 'password')}
      <label className="block font-semibold">Department
        <select name="department_id" required className="input">
          <option value="">Choose a department</option>
          {depts.map((d) => <option key={d._id} value={d._id}>{d.department_name}</option>)}
        </select>
      </label>
      {role === 'student'
        ? [field('semester', 'Semester'), field('section', 'Section (optional)', false)]
        : [field('expertise', 'Expertise (optional)', false), field('achievements', 'Achievements (optional)', false)]}
      <button className="btn w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      <p>Already registered? <Link className="text-bridge-deep underline" to="/login">Sign in</Link></p>
    </form>
  );
}
