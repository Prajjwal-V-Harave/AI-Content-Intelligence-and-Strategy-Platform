const mongoose = require('mongoose');
module.exports = mongoose.model('Recommendation', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  evidence: { type: Object, required: true }, result: { type: Object, required: true },
  demo: { type: Boolean, default: false }, model: String,
}, { timestamps: true }));
