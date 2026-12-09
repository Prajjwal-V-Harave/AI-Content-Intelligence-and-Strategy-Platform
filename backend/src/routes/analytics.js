const router = require('express').Router(); const mongoose = require('mongoose');
const Content = require('../models/Content'); const Analysis = require('../models/Analysis'); const auth = require('../middleware/auth');
const { computeOverview, analysisSummary } = require('../services/analytics'); const { analyzeContent } = require('../services/gemini');
router.use(auth);
router.get('/overview', async (req, res, next) => { try {
  const items = await Content.find({ user: req.userId }).lean();
  res.json({ success: true, data: computeOverview(items) });
} catch (e) { next(e); } });
router.post('/analyze/:contentId', async (req, res, next) => { try {
  const c = await Content.findOne({ _id: req.params.contentId, user: req.userId });
  if (!c) return res.status(404).json({ success: false, error: 'Content not found' });
  const { result, demo, model } = await analyzeContent(c);
  const a = await Analysis.create({ user: req.userId, content: c._id, result, demo, model });
  res.status(201).json({ success: true, data: a, ...(demo && { notice: 'DEMO MODE: mock analysis, no Gemini key configured' }) });
} catch (e) { if (/Invalid AI|non-JSON/.test(e.message)) e.status = 502; next(e); } });
router.get('/analyses', async (req, res, next) => { try {
  const rows = (await Analysis.find({ user: req.userId }).sort({ createdAt: -1 }).limit(300).populate('content', 'title platform engagementRate publishedAt').lean()).filter((r) => r.content);
  res.json({ success: true, data: rows, summary: analysisSummary(rows) });
} catch (e) { next(e); } });
module.exports = router;
