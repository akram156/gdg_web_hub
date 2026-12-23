export const fullName = (u) => (u ? `${u.firstName} ${u.lastName}`.trim() : '');
export const initials = (u) => (u ? `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase() : '');

export const formatDate = (value) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : '—';

export const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
