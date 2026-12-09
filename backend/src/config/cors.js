// Never falls back to "*". Production requires an explicit allow-list.
module.exports = (env = process.env) => {
  const list = (env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  const prod = env.NODE_ENV === 'production';
  if (prod && list.includes('*')) throw new Error('CLIENT_ORIGIN must not be "*" in production');
  if (!list.length) { if (prod) throw new Error('CLIENT_ORIGIN is required in production'); list.push('http://localhost:5173'); }
  return { origin: (origin, cb) => cb(null, !origin || list.includes(origin)) };
};
