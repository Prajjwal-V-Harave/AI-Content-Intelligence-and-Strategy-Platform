const BASE = import.meta.env.VITE_API_URL || '/api';
export const tokenStore = { get: () => localStorage.getItem('token'), set: (t) => localStorage.setItem('token', t), clear: () => localStorage.removeItem('token') };
export class ApiError extends Error { constructor(m, status, details) { super(m); this.status = status; this.details = details; } }
async function req(path, { method = 'GET', body, form, params } = {}) {
  const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)) : '';
  const headers = {}; if (tokenStore.get()) headers.Authorization = 'Bearer ' + tokenStore.get();
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try { res = await fetch(BASE + path + qs, { method, headers, body: form || (body && JSON.stringify(body)) }); }
  catch { throw new ApiError('Cannot reach the server. Is the backend running?', 0); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && tokenStore.get()) { tokenStore.clear(); window.dispatchEvent(new Event('auth:logout')); }
  if (!res.ok || data.success === false) {
    const detail = data.details?.map((d) => `${d.path?.join('.')}: ${d.message}`).join('; ');
    throw new ApiError([data.error, detail].filter(Boolean).join(' - ') || 'Request failed', res.status, data.details);
  }
  return data;
}
export const api = {
  login: (b) => req('/auth/login', { method: 'POST', body: b }), register: (b) => req('/auth/register', { method: 'POST', body: b }), me: () => req('/auth/me'),
  health: () => req('/health'), overview: () => req('/analytics/overview'),
  listContent: (params) => req('/content', { params }), createContent: (b) => req('/content', { method: 'POST', body: b }),
  updateContent: (id, b) => req(`/content/${id}`, { method: 'PUT', body: b }), deleteContent: (id) => req(`/content/${id}`, { method: 'DELETE' }),
  analyses: () => req('/analytics/analyses'), analyze: (id) => req(`/analytics/analyze/${id}`, { method: 'POST' }),
  generateRecommendations: () => req('/recommendations/generate', { method: 'POST' }), listRecommendations: () => req('/recommendations'),
  chat: (b) => req('/assistant/chat', { method: 'POST', body: b }),
  listCalendar: (params) => req('/calendar', { params }), createCalendar: (b) => req('/calendar', { method: 'POST', body: b }),
  updateCalendar: (id, b) => req(`/calendar/${id}`, { method: 'PUT', body: b }), deleteCalendar: (id) => req(`/calendar/${id}`, { method: 'DELETE' }),
  importCsv: (file) => { const f = new FormData(); f.append('file', file); return req('/content/import', { method: 'POST', form: f }); },
};
