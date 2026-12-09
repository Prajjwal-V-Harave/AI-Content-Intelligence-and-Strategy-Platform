export const PLATFORMS = [{ value: 'instagram', label: 'Instagram', color: '#e1306c' }, { value: 'youtube', label: 'YouTube', color: '#ef4444' }, { value: 'linkedin', label: 'LinkedIn', color: '#0a66c2' }, { value: 'twitter', label: 'X / Twitter', color: '#0f172a' }];
export const platformLabel = (v) => PLATFORMS.find((p) => p.value === v)?.label || v;
export const platformColor = (v) => PLATFORMS.find((p) => p.value === v)?.color || '#6366f1';
export const compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
export const pct = (n) => `${(n || 0).toFixed(2)}%`;
export const ymd = (d) => d.toISOString().slice(0, 10);
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
export function nextWeekday(name) { // next occurrence (from tomorrow) of a weekday name; falls back to tomorrow
  const t = new Date(); t.setUTCHours(0, 0, 0, 0); t.setUTCDate(t.getUTCDate() + 1);
  const i = DAYS.indexOf(String(name || '').toLowerCase()); if (i < 0) return ymd(t);
  t.setUTCDate(t.getUTCDate() + ((i - t.getUTCDay() + 7) % 7)); return ymd(t);
}
