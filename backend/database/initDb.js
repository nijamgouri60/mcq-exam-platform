/**
 * MongoDB one-time setup.
 * Usage: npm run initdb
 * Optional sample data: npm run initdb -- --seed
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const UserSession = require('../models/UserSession');
const ExamSession = require('../models/ExamSession');
const Answer = require('../models/Answer');
const Result = require('../models/Result');
const AnalysisJob = require('../models/AnalysisJob');

async function run() {
  await connectDB();
  try {
    console.log('Creating/verifying MongoDB indexes ...');
    await Promise.all([User, Exam, Question, UserSession, ExamSession, Answer, Result, AnalysisJob].map(m => m.syncIndexes()));
    console.log('Indexes are ready.');

    if (process.argv.includes('--seed')) {
      console.log('Seeding sample users, exam and questions ...');
      const passwordHash = await bcrypt.hash('Password123', 10);
      const examiner = await User.findOneAndUpdate(
        { email: 'admin@example.com' },
        { $set: { name: 'Admin Examiner', passwordHash, role: 'examiner', isActive: true } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      await User.findOneAndUpdate(
        { email: 'student@example.com' },
        { $set: { name: 'Test Student', passwordHash, role: 'student', rollNumber: '2026CS001', isActive: true } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      let exam = await Exam.findOne({ title: 'Data Structures - Unit Test 1', createdBy: examiner._id });
      if (!exam) exam = await Exam.create({ title: 'Data Structures - Unit Test 1', description: 'Covers arrays, linked lists, stacks and queues.', durationMinutes: 30, negativeMarking: 0.25, isPublished: true, createdBy: examiner._id });
      const questionCount = await Question.countDocuments({ examId: exam._id });
      if (!questionCount) {
        await Question.insertMany([
          { examId: exam._id, questionText: 'Which data structure uses FIFO order?', optionA: 'Stack', optionB: 'Queue', optionC: 'Tree', optionD: 'Graph', correctOption: 'B', marks: 10, displayOrder: 1 },
          { examId: exam._id, questionText: 'What is the time complexity of binary search on a sorted array?', optionA: 'O(n)', optionB: 'O(n log n)', optionC: 'O(log n)', optionD: 'O(1)', correctOption: 'C', marks: 10, displayOrder: 2 },
          { examId: exam._id, questionText: 'Which of these is NOT a linear data structure?', optionA: 'Array', optionB: 'Linked List', optionC: 'Stack', optionD: 'Tree', correctOption: 'D', marks: 10, displayOrder: 3 },
          { examId: exam._id, questionText: 'Push and pop operations belong to which data structure?', optionA: 'Queue', optionB: 'Stack', optionC: 'Tree', optionD: 'Hash Map', correctOption: 'B', marks: 10, displayOrder: 4 },
          { examId: exam._id, questionText: 'What does LIFO stand for?', optionA: 'Last In First Out', optionB: 'Last In Final Out', optionC: 'Least In First Out', optionD: 'Last Index First Out', correctOption: 'A', marks: 10, displayOrder: 5 }
        ]);
        await Exam.updateOne({ _id: exam._id }, { $set: { totalMarks: 50 } });
      }
      console.log('Seed complete. Local test password for both accounts: Password123');
    }
  } finally {
    await disconnectDB();
  }
}
run().catch(err => { console.error('Database initialization failed:', err.message); process.exitCode = 1; });
