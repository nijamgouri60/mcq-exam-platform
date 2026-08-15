const mongoose = require('mongoose');

const analysisJobSchema = new mongoose.Schema({
  sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamSession', required: true, unique: true, index: true },
  status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending', index: true },
  retryCount: { type: Number, default: 0 },
  lastError: { type: String, default: null },
}, { timestamps: true, collection: 'analysis_jobs' });

module.exports = mongoose.model('AnalysisJob', analysisJobSchema);
