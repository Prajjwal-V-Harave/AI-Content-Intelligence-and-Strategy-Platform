const router = require('express').Router(); const { z } = require('zod');
const Cal = require('../models/CalendarEntry'); const auth = require('../middleware/auth');
const body = z.object({ title: z.string().trim().min(1).max(300), description: z.string().max(3000).optional().default(''),
  platform: z.enum(['instagram', 'youtube', 'linkedin', 'twitter']), category: z.string().trim().max(60).optional().default('General'),
  plannedDate: z.coerce.date(), status: z.enum(['planned', 'drafted', 'published']).optional().default('planned') });
router.use(auth);
router.post('/', async (req, res, next) => { try { res.status(201).json({ success: true, data: await Cal.create({ ...body.parse(req.body), user: req.userId }) }); } catch (e) { next(e); } });
router.get('/', async (req, res, next) => { try {
  const q = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), status: z.enum(['planned', 'drafted', 'published']).optional() }).parse(req.query);
  const f = { user: req.userId, ...(q.status && { status: q.status }), ...((q.from || q.to) && { plannedDate: { ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) } }) };
  res.json({ success: true, data: await Cal.find(f).sort({ plannedDate: 1 }) });
} catch (e) { next(e); } });
router.put('/:id', async (req, res, next) => { try {
  const c = await Cal.findOneAndUpdate({ _id: req.params.id, user: req.userId }, body.parse(req.body), { new: true });
  if (!c) return res.status(404).json({ success: false, error: 'Not found' }); res.json({ success: true, data: c });
} catch (e) { next(e); } });
router.delete('/:id', async (req, res, next) => { try {
  const c = await Cal.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!c) return res.status(404).json({ success: false, error: 'Not found' }); res.json({ success: true, data: { id: c.id } });
} catch (e) { next(e); } });
module.exports = router;
