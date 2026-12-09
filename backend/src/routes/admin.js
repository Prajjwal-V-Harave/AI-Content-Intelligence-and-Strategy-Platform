const router = require('express').Router();
const auth = require('../middleware/auth'); const requireAdmin = require('../middleware/requireAdmin');
const User = require('../models/User'); const Content = require('../models/Content'); const Analysis = require('../models/Analysis');
const Recommendation = require('../models/Recommendation'); const CalendarEntry = require('../models/CalendarEntry');
router.use(auth, requireAdmin);

router.get('/users', async (req, res, next) => { try {
  const users = await User.find().select('name email role createdAt').sort({ createdAt: -1 }).lean();
  const counts = await Content.aggregate([{ $group: { _id: '$user', count: { $sum: 1 } } }]);
  const byUser = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ success: true, data: users.map((u) => ({ ...u, contentCount: byUser[String(u._id)] || 0 })) });
} catch (e) { next(e); } });

router.delete('/users/:id', async (req, res, next) => { try {
  if (req.params.id === req.userId) return res.status(400).json({ success: false, error: 'You cannot delete your own account' });
  const u = await User.findByIdAndDelete(req.params.id);
  if (!u) return res.status(404).json({ success: false, error: 'Not found' });
  await Promise.all([Content, Analysis, Recommendation, CalendarEntry].map((M) => M.deleteMany({ user: u._id })));
  res.json({ success: true, data: { id: u.id } });
} catch (e) { next(e); } });
module.exports = router;