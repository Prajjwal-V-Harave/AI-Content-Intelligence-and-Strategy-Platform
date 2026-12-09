const router = require('express').Router(); const multer = require('multer'); const { z } = require('zod');
const Content = require('../models/Content'); const auth = require('../middleware/auth');
const { parseContentCsv, dedupeKey } = require('../utils/csv'); const { engagementRate } = require('../utils/engagement');
const MAX_CSV_BYTES = 5 * 1024 * 1024;
const CSV_MIMES = ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain'];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_CSV_BYTES, files: 1 },
  fileFilter: (req, file, cb) => (file.originalname.toLowerCase().endsWith('.csv') && CSV_MIMES.includes(file.mimetype)
    ? cb(null, true) : cb(Object.assign(new Error('Only .csv files are allowed'), { status: 415 }))) });
const n = z.coerce.number().min(0).default(0);
const body = z.object({ title: z.string().trim().min(1).max(300), description: z.string().max(5000).optional().default(''),
  platform: z.enum(['instagram', 'youtube', 'linkedin', 'twitter']), publishedAt: z.coerce.date(),
  metrics: z.object({ likes: n, comments: n, shares: n, views: n, impressions: n }).default({}) });
const build = (d) => ({ ...d, engagementRate: engagementRate(d.metrics), dedupeKey: dedupeKey(d.platform, d.title, d.publishedAt) });
router.use(auth);
router.post('/', async (req, res, next) => { try {
  const c = await Content.create({ ...build(body.parse(req.body)), user: req.userId });
  res.status(201).json({ success: true, data: c });
} catch (e) { next(e); } });
router.get('/', async (req, res, next) => { try {
  const q = z.object({ page: z.coerce.number().min(1).default(1), limit: z.coerce.number().min(1).max(100).default(20),
    platform: z.string().optional(), search: z.string().max(100).optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional(),
    minEngagement: z.coerce.number().optional(), sort: z.enum(['publishedAt', 'engagementRate']).default('publishedAt') }).parse(req.query);
  const f = { user: req.userId };
  if (q.platform) f.platform = q.platform;
  if (q.search) { const re = new RegExp(q.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); f.$or = [{ title: re }, { description: re }]; }
  if (q.from || q.to) f.publishedAt = { ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) };
  if (q.minEngagement != null) f.engagementRate = { $gte: q.minEngagement };
  const [items, total] = await Promise.all([
    Content.find(f).sort({ [q.sort]: -1 }).skip((q.page - 1) * q.limit).limit(q.limit), Content.countDocuments(f)]);
  res.json({ success: true, data: items, pagination: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } });
} catch (e) { next(e); } });
router.put('/:id', async (req, res, next) => { try {
  const c = await Content.findOneAndUpdate({ _id: req.params.id, user: req.userId }, build(body.parse(req.body)), { new: true });
  if (!c) return res.status(404).json({ success: false, error: 'Not found' }); res.json({ success: true, data: c });
} catch (e) { next(e); } });
router.delete('/:id', async (req, res, next) => { try {
  const c = await Content.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!c) return res.status(404).json({ success: false, error: 'Not found' }); res.json({ success: true, data: { id: c.id } });
} catch (e) { next(e); } });
router.post('/import', upload.single('file'), async (req, res, next) => { try {
  if (!req.file) return res.status(400).json({ success: false, error: 'CSV file required (field "file")' });
  if (req.file.buffer.includes(0)) return res.status(415).json({ success: false, error: 'File is not a text CSV' });
  const { valid, errors } = parseContentCsv(req.file.buffer.toString('utf8'));
  let inserted = 0, duplicates = 0;
  if (valid.length) {
    try { const r = await Content.insertMany(valid.map((v) => ({ ...v, user: req.userId })), { ordered: false }); inserted = r.length; }
    catch (e) { if (e.code !== 11000 && !e.writeErrors) throw e; inserted = e.insertedDocs?.length ?? 0; duplicates = valid.length - inserted; }
  }
  res.status(errors.length && !inserted ? 422 : 200).json({ success: !(errors.length && !inserted), data: { inserted, duplicates, rejected: errors.length, errors: errors.slice(0, 50) } });
} catch (e) { next(e); } });
module.exports = router;
