const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 150 },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student', 'examiner', 'admin'], default: 'student' },
  rollNumber: { type: String, default: null, trim: true, maxlength: 50 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true, collection: 'users' });

module.exports = mongoose.model('User', userSchema);
