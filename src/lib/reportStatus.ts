export const REPORT_GROUPS = [
  { key: '', label: 'All reports', color: '#2563eb', match: [] as string[] },
  { key: 'awaiting', label: 'Awaiting review', color: '#f59e0b', match: ['awaiting_review', 'pending'] },
  { key: 'correction', label: 'Needs correction', color: '#dc2626',
    match: ['needs_correction', 'needs_revision', 'returned', 'rejected'] },
  { key: 'accepted', label: 'Accepted', color: '#16a34a', match: ['accepted', 'approved', 'verified'] },
  { key: 'sitrep', label: 'In SitRep', color: '#7c3aed', match: ['in_sitrep'] },
];

export function inGroup(r: { bdrrmo_status?: string | null; status?: string | null }, key: string) {
  const group = REPORT_GROUPS.find((g) => g.key === key);
  return !key || !!group?.match.includes(r.bdrrmo_status ?? r.status ?? 'pending');
}