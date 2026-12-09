const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 300 },
  description: { type: String, default: '', maxlength: 3000 },
  platform: { type: String, enum: ['instagram', 'youtube', 'linkedin', 'twitter'], required: true },
  category: { type: String, default: 'General', trim: true },
  plannedDate: { type: Date, required: true },
  status: { type: String, enum: ['planned', 'drafted', 'published'], default: 'planned' },
  content: { type: mongoose.Schema.Types.ObjectId, ref: 'Content' },
}, { timestamps: true });
s.index({ user: 1, plannedDate: 1 });
module.exports = mongoose.model('CalendarEntry', s);
