const { parse } = require('csv-parse/sync');
const crypto = require('crypto');
const { z } = require('zod');
const { engagementRate } = require('./engagement');
const PLATFORMS = ['instagram', 'youtube', 'linkedin', 'twitter'];
const num = z.coerce.number().min(0).default(0);
const rowSchema = z.object({
  title: z.string().trim().min(1).max(300),
  description: z.string().trim().max(5000).optional().default(''),
  platform: z.string().trim().toLowerCase().transform((p) => (p === 'x' ? 'twitter' : p)).pipe(z.enum(PLATFORMS)),
  publishedAt: z.coerce.date(),
  likes: num, comments: num, shares: num, views: num, impressions: num,
});
const REQUIRED = ['title', 'platform', 'publishedAt'];
const dedupeKey = (platform, title, date) =>
  crypto.createHash('sha256').update(`${platform}|${title.toLowerCase()}|${date.toISOString().slice(0, 10)}`).digest('hex');

function parseContentCsv(input) {
  let records;
  try {
    records = parse(input, { columns: (h) => h.map((x) => x.trim()), skip_empty_lines: true, trim: true, bom: true });
  } catch (e) { return { valid: [], errors: [{ row: 0, message: `Malformed CSV: ${e.message}` }] }; }
  if (!records.length) return { valid: [], errors: [{ row: 0, message: 'CSV has no data rows' }] };
  const missing = REQUIRED.filter((h) => !(h in records[0]));
  if (missing.length) return { valid: [], errors: [{ row: 0, message: `Missing columns: ${missing.join(', ')}` }] };
  const valid = [], errors = [], seen = new Set();
  records.forEach((r, i) => {
    const p = rowSchema.safeParse(r);
    if (!p.success) return errors.push({ row: i + 2, message: p.error.issues.map((x) => `${x.path[0]}: ${x.message}`).join('; ') });
    const d = p.data, key = dedupeKey(d.platform, d.title, d.publishedAt);
    if (seen.has(key)) return errors.push({ row: i + 2, message: 'Duplicate within file' });
    seen.add(key);
    const metrics = { likes: d.likes, comments: d.comments, shares: d.shares, views: d.views, impressions: d.impressions };
    valid.push({ title: d.title, description: d.description, platform: d.platform, publishedAt: d.publishedAt,
      metrics, engagementRate: engagementRate(metrics), dedupeKey: key });
  });
  return { valid, errors };
}
module.exports = { parseContentCsv, dedupeKey, rowSchema };
