import { NavLink } from 'react-router-dom';

export default function AdminTabs() {
  return (
    <nav aria-label="User management" className="flex gap-2">
      {[['/admin/verifications', 'Pending verifications'], ['/admin/users', 'All users']].map(([to, l]) => (
        <NavLink key={to} to={to} className={({ isActive }) => `rounded-btn px-4 py-2 font-semibold no-underline ${isActive ? 'bg-bridge-deep !text-white' : 'border border-bridge !text-bridge-deep hover:bg-bridge-mist'}`}>{l}</NavLink>))}
    </nav>
  );
}
