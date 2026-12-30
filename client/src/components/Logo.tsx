import { Link } from 'react-router-dom';

export default function Logo({ to = '/welcome', light = false }: { to?: string; light?: boolean }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2 text-lg font-semibold no-underline ${light ? '!text-white' : '!text-ink'}`}>
      <span className="bridge-gradient flex h-9 w-9 items-center justify-center rounded-btn text-white">
        <span className="material-symbols-outlined" aria-hidden="true">hub</span></span>
      Skill Bridge
    </Link>
  );
}
