import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Chip, Icon, nameOf, PageHeader, StatusChip, statusOf, courseOf } from '../components/ui';

const Stat = ({ icon, label, value, sub, to }: { icon: string; label: string; value: number; sub: string; to: string }) => (
  <Link to={to} className="card flex items-start gap-4 no-underline transition hover:-translate-y-0.5 hover:shadow-md">
    <span className="rounded-btn bg-bridge-mist p-3 text-bridge-deep"><Icon name={icon} /></span>
    <span><span className="block text-ink-soft">{label}</span><span className="block text-3xl font-bold !text-ink">{value ?? 0}</span><span className="text-ink-soft">{sub}</span></span>
  </Link>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/users/me/dashboard').then((r) => setD(r.data.data)).catch((e) => setError(errorText(e))); }, []);
  const isStudent = user?.role === 'student';
  const r = d?.resources;
  return (
    <section className="space-y-6">
      <PageHeader title={`Welcome back, ${user?.name.split(' ')[0]}`} sub="Here is your study activity and upcoming sessions.">
        {isStudent && <Link className="btn-outline no-underline" to="/skills">Request a skill</Link>}
        <Link className="btn no-underline !text-white" to="/notes/upload"><Icon name="upload_file" /> Upload note</Link>
      </PageHeader>
      {error && <p role="alert" className="error">{error}</p>}
      {d && <>
        <div className="grid gap-6 sm:grid-cols-3">
          <Stat to="/my-notes" icon="description" label="My notes" value={r?.total} sub={`${r?.approved ?? 0} approved · ${r?.pending ?? 0} pending`} />
          {isStudent && <Stat to="/skills" icon="diversity_3" label="Open requests" value={d.skill_requests?.open} sub={`${d.skill_requests?.mentor_selected ?? 0} with a mentor`} />}
          <Stat to="/notifications" icon="notifications" label="Unread notifications" value={d.notifications?.unread_count} sub="Tap to open" />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Your recent notes</h2>
            <Link className="font-semibold underline" to="/notes">Browse library →</Link></div>
          {!r?.recent?.length && <p className="card">No uploads yet. <Link className="underline" to="/notes/upload">Upload your first note</Link>.</p>}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {r?.recent?.map((n: any) => (
              <div key={n._id} className="card space-y-2">
                <div className="flex items-center justify-between"><Chip>{courseOf(n).split(' ').slice(0, 2).join(' ') || 'Note'}</Chip><StatusChip status={statusOf(n)} /></div>
                <h3 className="text-lg font-semibold">{n.title}</h3></div>))}
          </div>
        </div>
        {isStudent && <div className="grid gap-6 md:grid-cols-2">
          <div className="card space-y-2"><h2 className="text-lg font-semibold">Upcoming sessions</h2>
            {!d.upcoming_sessions?.length && <p className="text-ink-soft">Nothing scheduled yet.</p>}
            {d.upcoming_sessions?.map((s: any) => <p key={s._id} className="flex items-center gap-2"><Icon name="event" />{new Date(s.scheduled_at).toLocaleString()} · {s.session_mode === 'online' ? 'Online' : 'In person'}</p>)}</div>
          <div className="card space-y-2"><h2 className="text-lg font-semibold">My recent requests</h2>
            {!d.skill_requests?.recent?.length && <p className="text-ink-soft">No requests yet.</p>}
            {d.skill_requests?.recent?.map((q: any) => (
              <Link key={q._id} to={`/skills/${q._id}`} className="flex items-center justify-between no-underline"><span className="!text-ink">{nameOf(q.skill_id, 'Skill')}</span><StatusChip status={q.status} /></Link>))}</div>
        </div>}
      </>}
    </section>
  );
}
