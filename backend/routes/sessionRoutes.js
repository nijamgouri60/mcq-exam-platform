const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/exams/:examId/start', authenticate, authorize('student'), sessionController.startSession);
router.post('/:sessionId/answers', authenticate, authorize('student'), sessionController.saveAnswer);
router.get('/:sessionId/status', authenticate, authorize('student'), sessionController.getSessionStatus);
router.post('/:sessionId/submit', authenticate, authorize('student'), sessionController.submitSession);

module.exports = router;
