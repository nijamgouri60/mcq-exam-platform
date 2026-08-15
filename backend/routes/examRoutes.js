const express = require('express');

const router =
  express.Router();

const examController =
  require('../controllers/examController');

const {
  authenticate,
  authorize
} = require('../middleware/auth');


// =========================================
// STUDENT
// =========================================

router.get(
  '/',
  authenticate,
  examController.listExams
);

router.get(
  '/:examId/attempt',
  authenticate,
  authorize('student'),
  examController.getExamForAttempt
);


// =========================================
// EXAMINER / ADMIN
// =========================================

router.get(
  '/mine',
  authenticate,
  authorize('examiner', 'admin'),
  examController.listMyExams
);


// Get one existing exam for management
router.get(
  '/:examId/manage',
  authenticate,
  authorize('examiner', 'admin'),
  examController.getExamForManagement
);


// Create new exam
router.post(
  '/',
  authenticate,
  authorize('examiner', 'admin'),
  examController.createExam
);


// Update existing exam
router.patch(
  '/:examId',
  authenticate,
  authorize('examiner', 'admin'),
  examController.updateExam
);


// Add questions to existing exam
router.post(
  '/:examId/questions',
  authenticate,
  authorize('examiner', 'admin'),
  examController.addQuestions
);


// Publish / unpublish
router.patch(
  '/:examId/publish',
  authenticate,
  authorize('examiner', 'admin'),
  examController.setPublishStatus
);

module.exports = router;