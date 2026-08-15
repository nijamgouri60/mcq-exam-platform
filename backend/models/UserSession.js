const mongoose = require('mongoose');

const userSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  jti: { type: String, required: true, unique: true, index: true },
  ipAddress: { type: String, default: null },
  userAgent: { type: String, default: null, maxlength: 255 },
  deviceLabel: { type: String, default: null, maxlength: 120 },
  loginAt: { type: Date, default: Date.now },
  logoutAt: { type: Date, default: null },
  isRevoked: { type: Boolean, default: false, index: true }
}, { collection: 'user_sessions' });

module.exports = mongoose.model('UserSession', userSessionSchema);
