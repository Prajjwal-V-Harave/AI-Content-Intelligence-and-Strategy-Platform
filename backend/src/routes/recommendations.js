const router = require('express').Router();
const Content = require('../models/Content'); const Analysis = require('../models/Analysis'); const Rec = require('../models/Recommendation');
const auth = require('../middleware/auth'); const { buildEvidence, generateRecommendations } = require('../services/recommendations');
router.use(auth);
router.post('/generate', async (req, res, next) => { try {
  const items = await Content.find({ user: req.userId }).lean();
  if (items.length < 3) return res.status(400).json({ success: false, error: 'Add at least 3 content items first' });
  const analyses = await Analysis.find({ user: req.userId }).sort({ createdAt: 1 }).lean();
  const evidence = buildEvidence(items, analyses);
  const { result, demo, model } = await generateRecommendations(evidence);
  const rec = await Rec.create({ user: req.userId, evidence, result, demo, model });
  res.status(201).json({ success: true, data: rec, ...(demo && { notice: 'DEMO MODE: rule-based output, no Gemini key configured' }) });
} catch (e) { if (/Invalid AI|non-JSON/.test(e.message)) e.status = 502; next(e); } });
router.get('/', async (req, res, next) => { try {
  res.json({ success: true, data: await Rec.find({ user: req.userId }).sort({ createdAt: -1 }).limit(10) });
} catch (e) { next(e); } });
module.exports = router;
