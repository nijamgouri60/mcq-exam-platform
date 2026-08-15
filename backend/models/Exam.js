const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: null },
  durationMinutes: { type: Number, required: true, min: 1, default: 60 },
  totalMarks: { type: Number, default: 0 },
  negativeMarking: { type: Number, min: 0, default: 0 },
  startWindow: { type: Date, default: null },
  endWindow: { type: Date, default: null },
  isPublished: { type: Boolean, default: false, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: { createdAt: true, updatedAt: false }, collection: 'exams' });

module.exports = mongoose.model('Exam', examSchema);
