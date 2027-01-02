const chip: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800', approved: 'bg-emerald-50 text-emerald-800',
  rejected: 'bg-danger-mist text-danger', blocked: 'bg-danger-mist text-danger',
  verified: 'bg-emerald-50 text-emerald-800', active: 'bg-emerald-50 text-emerald-800', completed: 'bg-emerald-50 text-emerald-800',
  suspended: 'bg-orange-50 text-orange-700',
};
export const StatusChip = ({ status }: { status: string }) => (
  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${chip[status] ?? 'bg-bridge-mist text-bridge-deep'}`}>{status}</span>
);
export const Stars = ({ value }: { value: number }) => (
  <span aria-label={`${value} out of 5`} className="text-amber-500">{'★'.repeat(value)}{'☆'.repeat(5 - value)} <span className="text-ink-soft">{value}/5</span></span>
);
// Server field names vary slightly (status vs approval_status, populated vs id), so read defensively.
export const statusOf = (r: any): string => r.approval_status ?? r.status ?? 'pending';
export const courseOf = (r: any): string =>
  typeof r.course_id === 'object' && r.course_id ? `${r.course_id.course_code} ${r.course_id.course_name ?? ''}` : '';
// Ids may arrive as a string or a populated object.
export const idOf = (x: any): string | undefined => (x && typeof x === 'object' ? x._id ?? x.id : x);
export const nameOf = (x: any, fallback = 'Student'): string => (x && typeof x === 'object' ? x.name ?? x.skill_name ?? fallback : fallback);

import { ReactNode } from 'react';
export const PageHeader = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => (
  <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
    <div><h1>{title}</h1>{sub && <p className="mt-1 text-ink-soft">{sub}</p>}</div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);
export const Chip = ({ children, tone = 'bridge' }: { children: ReactNode; tone?: 'bridge' | 'orchid' | 'rose' }) => (
  <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${tone === 'orchid' ? 'bg-orchid-mist text-orchid-deep' : tone === 'rose' ? 'bg-rose-100 text-rose-800' : 'bg-bridge-mist text-bridge-deep'}`}>{children}</span>
);
export const Icon = ({ name, className = '' }: { name: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{name}</span>
);
export const StarPicker = ({ value, onChange }: { value: number; onChange: (n: number) => void }) => (
  <div role="group" aria-label="Rating" className="flex items-center gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={value === n} onClick={() => onChange(n)}
        className={`text-3xl leading-none ${n <= value ? 'text-amber-500' : 'text-blush-border'} hover:text-amber-500`}>★</button>))}
    <span className="ml-2 font-semibold">{value} / 5</span>
  </div>
);
export const Initials = ({ name, size = 'h-10 w-10' }: { name: string; size?: string }) => (
  <span aria-hidden="true" className={`flex ${size} shrink-0 items-center justify-center rounded-full border-2 border-bridge bg-bridge-mist text-xs font-semibold text-bridge-deep`}>
    {name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
);
