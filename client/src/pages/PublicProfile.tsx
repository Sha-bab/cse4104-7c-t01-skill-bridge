import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, errorText } from '../services/api';
import Avatar from '../components/Avatar';

export default function PublicProfile() {
  const { id } = useParams();
  const [u, setU] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/users/${id}`).then((r) => setU(r.data.data)).catch((e) => setError(errorText(e))); }, [id]);
  if (!u) return error ? <p role="alert" className="error">{error}</p> : <p>Loading…</p>;
  const group = (t: string) => u.skills?.filter((s: any) => s.skill_type === t) ?? [];
  const chips = (list: any[]) => list.length
    ? <ul className="flex flex-wrap gap-2">{list.map((s) => <li key={s.skill_id} className="rounded-full bg-bridge-mist px-2.5 py-1 text-xs font-semibold text-bridge-deep">{s.skill_name} · {s.proficiency_level}</li>)}</ul>
    : <p className="text-ink-soft">None listed.</p>;
  return (
    <section className="card space-y-3">
      <div className="flex items-center gap-4"><Avatar userId={u.id} name={u.name} has={!!u.profile_picture} />
        <div><h1>{u.name}</h1><p className="capitalize text-ink-soft">{u.role}{u.department?.department_name && ` · ${u.department.department_name}`}</p></div></div>
      {u.mentor_rating?.count > 0 && <p>Mentor rating {u.mentor_rating.average} from {u.mentor_rating.count} review(s)</p>}
      {u.bio && <p>{u.bio}</p>}
      {u.expertise && <p><b>Expertise:</b> {u.expertise}</p>}
      {u.achievements && <p><b>Achievements:</b> {u.achievements}</p>}
      <h2 className="font-semibold">Can teach</h2>{chips(group('offered'))}
      <h2 className="font-semibold">Wants to learn</h2>{chips(group('wanted'))}
    </section>
  );
}
