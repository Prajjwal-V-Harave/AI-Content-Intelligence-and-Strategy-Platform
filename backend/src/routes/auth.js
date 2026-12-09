const router = require('express').Router();
const bcrypt = require('bcryptjs'); const jwt = require('jsonwebtoken'); const { z } = require('zod');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit'); const User = require('../models/User'); const auth = require('../middleware/auth');
const sign = (id) => jwt.sign({ sub: id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const reg = z.object({ name: z.string().trim().min(1), email: z.string().email(), password: z.string().min(8) });
router.post('/register', registerLimiter, async (req, res, next) => { try {
  const d = reg.parse(req.body);
  if (await User.exists({ email: d.email.toLowerCase() })) return res.status(409).json({ success: false, error: 'Email already registered' });
  const u = await User.create({ name: d.name, email: d.email, passwordHash: await bcrypt.hash(d.password, 12) });
  res.status(201).json({ success: true, data: { token: sign(u.id), user: { id: u.id, name: u.name, email: u.email } } });
} catch (e) { next(e); } });
router.post('/login', loginLimiter, async (req, res, next) => { try {
  const d = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const u = await User.findOne({ email: d.email.toLowerCase() }).select('+passwordHash');
  if (!u || !(await bcrypt.compare(d.password, u.passwordHash))) return res.status(401).json({ success: false, error: 'Invalid credentials' });
  res.json({ success: true, data: { token: sign(u.id), user: { id: u.id, name: u.name, email: u.email } } });
} catch (e) { next(e); } });
router.get('/me', auth, async (req, res, next) => { try {
  const u = await User.findById(req.userId); if (!u) return res.status(404).json({ success: false, error: 'User not found' });
  res.json({ success: true, data: { id: u.id, name: u.name, email: u.email } });
} catch (e) { next(e); } });
module.exports = router;
