const router = require('express').Router(); const { z } = require('zod');
const Content = require('../models/Content'); const auth = require('../middleware/auth'); const { ask } = require('../services/assistant');
router.use(auth);
const schema = z.object({ question: z.string().trim().min(1).max(2000),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(4000) })).max(20).default([]) });
router.post('/chat', async (req, res, next) => { try {
  const { question, history } = schema.parse(req.body);
  const items = await Content.find({ user: req.userId }).lean();
  if (!items.length) return res.status(400).json({ success: false, error: 'Upload content before using the assistant' });
  res.json({ success: true, data: await ask(question, items, history) });
} catch (e) { next(e); } });
module.exports = router;
