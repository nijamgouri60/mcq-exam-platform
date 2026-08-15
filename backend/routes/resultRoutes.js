const express = require('express');

const router = express.Router();

const resultController =
  require('../controllers/resultController');

const {
  authenticate,
  authorize
} = require('../middleware/auth');


// =====================================================
// STUDENT RESULT
// =====================================================

router.get(
  '/session/:sessionId',
  authenticate,
  authorize('student'),
  resultController.getResultBySession
);


// =====================================================
// STUDENT - MY RESULTS
// =====================================================

router.get(
  '/mine',
  authenticate,
  authorize('student'),
  resultController.getMyResults
);


// =====================================================
// STUDENT - ANSWER ANALYSIS
// =====================================================
//
// After submitting an exam, the student can view:
//
// - Full question
// - All options
// - Student's selected answer
// - Correct answer
// - Correct / Wrong / Unanswered
// - Marks (+4 / -1 / 0)
//

router.get(
  '/session/:sessionId/analysis',
  authenticate,
  authorize('student'),
  resultController.getAnswerAnalysis
);


// =====================================================
// EXAMINER / ADMIN - EXAM ANALYTICS
// =====================================================

router.get(
  '/exam/:examId/analytics',
  authenticate,
  authorize(
    'examiner',
    'admin'
  ),
  resultController.getExamAnalytics
);


module.exports = router;