const jwt = require('jsonwebtoken');
module.exports = (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'Authentication required' });
  try { req.userId = jwt.verify(h.slice(7), process.env.JWT_SECRET).sub; next(); }
  catch { res.status(401).json({ success: false, error: 'Invalid or expired token' }); }
};
