import { useEffect, useState } from 'react';
import { api, errorText, User } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Status() {
  const { user } = useAuth();
  const [me, setMe] = useState<User | null>(user);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/users/me').then((r) => setMe(r.data.data.user)).catch((e) => setError(errorText(e)));
  }, []);
  const text = {
    pending: 'Your ID check is pending. An admin will review your account.',
    rejected: `Your ID check was rejected. ${me?.verification_reject_reason ?? ''}`,
    verified: 'Your account is verified.',
  };
  return (
    <div className="card space-y-3">
      <h1>Hello, {me?.name}</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {me && <p>{text[me.verification_status]}</p>}
      <button className="btn-outline" onClick={() => window.location.reload()}>Check again</button>
    </div>
  );
}
