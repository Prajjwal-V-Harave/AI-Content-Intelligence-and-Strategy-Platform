const User = require('../models/User');
module.exports = async (req, res, next) => {
  try {
    const u = await User.findById(req.userId).select('role');
    if (!u || u.role !== 'admin') return res.status(403).json({ success: false, error: 'Admin access required' });
    next();
  } catch (e) { next(e); }
};