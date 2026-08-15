const mongoose = require('mongoose');

const examSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
      index: true
    },

    ipAddress: {
      type: String,
      default: null
    },

    deviceInfo: {
      type: String,
      default: null,
      maxlength: 255
    },

    status: {
      type: String,
      enum: [
        'in_progress',
        'submitted',
        'auto_submitted',
        'processing',
        'evaluated'
      ],
      default: 'in_progress',
      index: true
    },

    startTime: {
      type: Date,
      default: Date.now
    },

    endTime: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'exam_sessions'
  }
);


// ==================================================
// IMPORTANT
// ==================================================
//
// DO NOT use:
// { userId: 1, examId: 1 }, { unique: true }
//
// A student must be able to attempt the same exam
// multiple times.
//
// Example:
//
// Student A + Exam 1
//   → Session 1
//   → Session 2
//   → Session 3
//
// ==================================================

module.exports =
  mongoose.model(
    'ExamSession',
    examSessionSchema
  );