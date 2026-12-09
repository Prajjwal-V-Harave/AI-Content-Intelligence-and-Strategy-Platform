const mongoose = require('mongoose');
const PLATFORMS = ['instagram', 'youtube', 'linkedin', 'twitter'];
const n = { type: Number, default: 0, min: 0 };
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 300 },
  description: { type: String, default: '', maxlength: 5000 },
  platform: { type: String, enum: PLATFORMS, required: true },
  publishedAt: { type: Date, required: true },
  metrics: { likes: n, comments: n, shares: n, views: n, impressions: n },
  engagementRate: { type: Number, default: 0 },
  dedupeKey: { type: String, required: true },
}, { timestamps: true });
s.index({ user: 1, dedupeKey: 1 }, { unique: true });
s.index({ user: 1, publishedAt: -1 });
s.index({ title: 'text', description: 'text' });
module.exports = mongoose.model('Content', s);
module.exports.PLATFORMS = PLATFORMS;
