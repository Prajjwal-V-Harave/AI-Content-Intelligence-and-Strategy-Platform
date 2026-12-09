const rateLimit = require('express-rate-limit');
const mk = (limit, windowMs, message, extra = {}) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { success: false, error: message }, ...extra });
module.exports = {
  loginLimiter: mk(+process.env.AUTH_LOGIN_MAX || 10, 15 * 60e3, 'Too many login attempts. Try again in 15 minutes.', { skipSuccessfulRequests: true }),
  registerLimiter: mk(+process.env.AUTH_REGISTER_MAX || 5, 60 * 60e3, 'Too many registration attempts. Try again later.'),
};
