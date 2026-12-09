const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  content: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', required: true, index: true },
  result: { type: Object, required: true },
  demo: { type: Boolean, default: false },
  model: String,
}, { timestamps: true });
module.exports = mongoose.model('Analysis', s);
