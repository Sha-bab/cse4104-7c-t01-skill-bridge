import axios from 'axios';

export type User = {
  id: string; name: string; email: string;
  role: 'student' | 'faculty' | 'admin';
  verification_status: 'pending' | 'verified' | 'rejected';
  verification_reject_reason?: string;
};
export type Session = { access_token: string; user: User };

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1';
export const api = axios.create({ baseURL, withCredentials: true });

let token: string | null = null; // memory only, never localStorage
export const getToken = () => token;
export const setToken = (t: string | null) => { token = t; };

// One shared refresh: the cookie rotates, so parallel calls would invalidate each other.
let pending: Promise<Session> | null = null;
export const refresh = () =>
  (pending ??= axios
    .post(`${baseURL}/auth/refresh`, null, { withCredentials: true })
    .then((r) => { token = r.data.data.access_token; return r.data.data as Session; })
    .finally(() => { pending = null; }));

api.interceptors.request.use((c) => {
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});
api.interceptors.response.use(undefined, async (e) => {
  const c = e.config;
  if (e.response?.status === 401 && !c._retried && !c.url.includes('login')) {
    c._retried = true;
    await refresh();
    return api(c);
  }
  throw e;
});

export const errorText = (e: unknown) => {
  const err = axios.isAxiosError(e) ? e.response?.data?.error : null;
  if (!err) return 'Could not reach the server. Try again.';
  return err.details?.reason ? `${err.message} Reason: ${err.details.reason}` : err.message;
};

// Files stream behind the Bearer token, so plain <a href> would be unauthorised.
export async function openPdf(path: string, name: string, download = true) {
  const r = await api.get(path, { responseType: 'blob' });
  const url = URL.createObjectURL(r.data);
  if (download) Object.assign(document.createElement('a'), { href: url, download: `${name}.pdf` }).click();
  else window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
