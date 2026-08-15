const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamSession', required: true, index: true },
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true, index: true },
  selectedOption: { type: String, enum: ['A', 'B', 'C', 'D', null], default: null },
  isMarkedForReview: { type: Boolean, default: false },
  status: { type: String, enum: ['not_visited', 'not_answered', 'answered', 'marked', 'answered_marked'], default: 'not_visited' },
  answeredAt: { type: Date, default: null }
}, { timestamps: false, collection: 'answers' });

answerSchema.index({ sessionId: 1, questionId: 1 }, { unique: true });

module.exports = mongoose.model('Answer', answerSchema);
