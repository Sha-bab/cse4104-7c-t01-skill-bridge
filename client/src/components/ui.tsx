const chip: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800', approved: 'bg-emerald-50 text-emerald-800',
  rejected: 'bg-danger-mist text-danger',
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
