const { ZodError } = require('zod'); const multer = require('multer');
const MULTER = { LIMIT_FILE_SIZE: [413, 'File too large. Maximum CSV size is 5 MB.'], LIMIT_UNEXPECTED_FILE: [400, 'Unexpected file field. Upload the CSV in the "file" field.'], LIMIT_FILE_COUNT: [400, 'Only one file may be uploaded.'] };
module.exports = (err, req, res, next) => {
  if (err instanceof multer.MulterError) { const [s, m] = MULTER[err.code] || [400, err.message]; return res.status(s).json({ success: false, error: m, code: err.code }); }
  if (err instanceof ZodError) return res.status(400).json({ success: false, error: 'Validation failed', details: err.issues });
  if (err.code === 11000) return res.status(409).json({ success: false, error: 'Duplicate entry' });
  if (err.name === 'CastError') return res.status(400).json({ success: false, error: 'Invalid id' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, error: status === 500 ? 'Internal server error' : err.message });
};
