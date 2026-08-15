const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  questionText: { type: String, required: true },
  optionA: { type: String, required: true, maxlength: 500 },
  optionB: { type: String, required: true, maxlength: 500 },
  optionC: { type: String, required: true, maxlength: 500 },
  optionD: { type: String, required: true, maxlength: 500 },
  correctOption: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
  marks: { type: Number, default: 1, min: 0 },
  displayOrder: { type: Number, default: 0 }
}, { timestamps: false, collection: 'questions' });

questionSchema.index({ examId: 1, displayOrder: 1 });

module.exports = mongoose.model('Question', questionSchema);
