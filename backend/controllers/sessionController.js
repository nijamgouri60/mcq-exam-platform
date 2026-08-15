const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const ExamSession = require('../models/ExamSession');
const Answer = require('../models/Answer');
const AnalysisJob = require('../models/AnalysisJob');
const workerPool = require('../workers/workerPool');

exports.startSession = async (req, res) => {
  try {
    const examId = req.params.examId;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(examId)) {
      return res.status(400).json({
        message: 'Invalid exam id.'
      });
    }

    // Verify that the exam exists and is published
    const exam = await Exam.findOne({
      _id: examId,
      isPublished: true
    })
      .select('durationMinutes')
      .lean();

    if (!exam) {
      return res.status(404).json({
        message: 'Exam not found or not published.'
      });
    }

    /*
     * IMPORTANT:
     * Only resume an EXISTING IN-PROGRESS session.
     *
     * If the previous session is submitted/auto_submitted,
     * create a completely new session.
     */
    const existing = await ExamSession.findOne({
      userId,
      examId,
      status: 'in_progress'
    })
      .sort({ startTime: -1 })
      .lean();

    if (existing) {
      return res.json({
        sessionId: existing._id,
        startTime: existing.startTime,
        resumed: true
      });
    }

    /*
     * No active session exists.
     * Therefore this is a NEW ATTEMPT.
     */
    const session = await ExamSession.create({
      userId,
      examId,
      ipAddress: req.ip,
      deviceInfo:
        req.headers['user-agent'] || null,
      status: 'in_progress'
    });

    /*
     * Create answer records for this NEW attempt.
     */
    const questionRows = await Question.find({
      examId
    })
      .select('_id')
      .lean();

    if (questionRows.length) {
      await Answer.insertMany(
        questionRows.map((q) => ({
          sessionId: session._id,
          questionId: q._id,
          status: 'not_visited'
        })),
        {
          ordered: false
        }
      );
    }

    return res.status(201).json({
      sessionId: session._id,
      startTime: session.startTime.toISOString(),
      resumed: false
    });

  } catch (err) {
    console.error(
      '[sessionController.startSession]',
      err
    );

    /*
     * If MongoDB still has a unique userId + examId index,
     * a second attempt will fail here.
     */
    if (err.code === 11000) {
      return res.status(409).json({
        message:
          'A unique session restriction still exists for this exam. Remove the old ExamSession unique index.'
      });
    }

    return res.status(500).json({
      message: 'Could not start exam session.'
    });
  }
};

exports.saveAnswer = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { questionId, selectedOption, markForReview } = req.body;
    if (!mongoose.isValidObjectId(sessionId) || !mongoose.isValidObjectId(questionId)) return res.status(400).json({ message: 'Invalid session or question id.' });
    const session = await ExamSession.findOne({ _id: sessionId, userId: req.user.id }).lean();
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    if (session.status !== 'in_progress') return res.status(409).json({ message: 'This exam session is no longer active.' });
    if (selectedOption && !['A','B','C','D'].includes(selectedOption)) return res.status(400).json({ message: 'selectedOption must be A, B, C or D.' });

    const answered = !!selectedOption;
    const marked = !!markForReview;
    const status = answered && marked ? 'answered_marked' : answered ? 'answered' : marked ? 'marked' : 'not_answered';
    const answer = await Answer.findOneAndUpdate(
      { sessionId, questionId },
      { $set: { selectedOption: selectedOption || null, isMarkedForReview: marked, status, answeredAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return res.json({ message: 'Answer saved.', status: answer.status });
  } catch (err) {
    console.error('[sessionController.saveAnswer]', err);
    return res.status(500).json({ message: 'Could not save answer.' });
  }
};

exports.getSessionStatus = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!mongoose.isValidObjectId(sessionId)) return res.status(400).json({ message: 'Invalid session id.' });
    const session = await ExamSession.findOne({ _id: sessionId, userId: req.user.id }).lean();
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    const answers = await Answer.find({ sessionId }).populate({ path: 'questionId', select: 'displayOrder' }).sort({ 'questionId.displayOrder': 1 }).lean();
    return res.json({ questions: answers.map(a => ({ question_id: a.questionId?._id, status: a.status, selected_option: a.selectedOption, display_order: a.questionId?.displayOrder })) });
  } catch (err) {
    console.error('[sessionController.getSessionStatus]', err);
    return res.status(500).json({ message: 'Could not fetch session status.' });
  }
};

exports.submitSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { autoSubmitted } = req.body;
    if (!mongoose.isValidObjectId(sessionId)) return res.status(400).json({ message: 'Invalid session id.' });
    const session = await ExamSession.findOne({ _id: sessionId, userId: req.user.id });
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    if (session.status !== 'in_progress') return res.status(409).json({ message: 'This exam has already been submitted.' });

    session.status = autoSubmitted ? 'auto_submitted' : 'submitted';
    session.endTime = new Date();
    await session.save();

    await AnalysisJob.findOneAndUpdate(
      { sessionId },
      { $set: { status: 'pending', retryCount: 0, lastError: null }, $setOnInsert: { sessionId } },
      { upsert: true, new: true }
    );
    workerPool.enqueueJob(sessionId.toString());
    return res.json({ message: 'Exam submitted. Your result is being processed.', sessionId });
  } catch (err) {
    console.error('[sessionController.submitSession]', err);
    return res.status(500).json({ message: 'Could not submit exam.' });
  }
};
