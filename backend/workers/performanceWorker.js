/**
 * MongoDB scoring worker
 *
 * Marking scheme:
 *   Correct answer   = +4
 *   Incorrect answer = -1
 *   Unanswered       = 0
 */

const {
  parentPort,
  workerData,
  threadId
} = require('worker_threads');

require('dotenv').config();

const mongoose = require('mongoose');

const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const ExamSession = require('../models/ExamSession');
const Result = require('../models/Result');
const AnalysisJob = require('../models/AnalysisJob');

const CORRECT_MARKS = 4;
const WRONG_MARKS = -1;

async function scoreSession(sessionId) {
  await mongoose.connect(
    process.env.MONGO_URI,
    {
      serverSelectionTimeoutMS: 10000
    }
  );

  const session =
    await ExamSession.findById(sessionId).lean();

  if (!session) {
    throw new Error(
      `Session ${sessionId} not found.`
    );
  }

  const exam =
    await Exam.findById(session.examId).lean();

  if (!exam) {
    throw new Error(
      `Exam for session ${sessionId} not found.`
    );
  }

  /*
   * Get ALL questions belonging to the exam.
   * This is important because the maximum score
   * is now based on number of questions × 4.
   */
  const questions =
    await Question.find({
      examId: session.examId
    })
    .sort({ displayOrder: 1 })
    .lean();

  const answers =
    await Answer.find({
      sessionId
    }).lean();

  const answerMap =
    new Map(
      answers.map(answer => [
        answer.questionId.toString(),
        answer
      ])
    );

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  let score = 0;

  for (const question of questions) {

    const answer =
      answerMap.get(
        question._id.toString()
      );

    /*
     * No answer submitted.
     */
    if (
      !answer ||
      !answer.selectedOption
    ) {
      unansweredCount += 1;
      continue;
    }

    /*
     * Correct answer.
     */
    if (
      String(answer.selectedOption).toUpperCase() ===
      String(question.correctOption).toUpperCase()
    ) {

      correctCount += 1;

      score += CORRECT_MARKS;

    }

    /*
     * Incorrect answer.
     */
    else {

      wrongCount += 1;

      score += WRONG_MARKS;
    }
  }

  /*
   * Maximum possible score.
   *
   * Example:
   * 10 questions × 4 = 40
   * 15 questions × 4 = 60
   */
  const totalMarks =
    questions.length * CORRECT_MARKS;

  /*
   * Never allow a negative final score.
   */
  score =
    Math.max(
      0,
      score
    );

  const percentage =
    totalMarks > 0
      ? (score / totalMarks) * 100
      : 0;

  const timeTakenSeconds =
    session.endTime &&
    session.startTime
      ? Math.max(
          0,
          Math.round(
            (
              new Date(session.endTime) -
              new Date(session.startTime)
            ) / 1000
          )
        )
      : null;

  await Result.findOneAndUpdate(
    { sessionId },

    {
      $set: {
        userId: session.userId,
        examId: session.examId,

        correctCount,
        wrongCount,
        unansweredCount,

        score:
          Number(
            score.toFixed(2)
          ),

        totalMarks,

        percentage:
          Number(
            percentage.toFixed(2)
          ),

        timeTakenSeconds,

        processedByWorker:
          `thread-${threadId}`,

        processedAt:
          new Date()
      }
    },

    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  );

  await ExamSession.updateOne(
    { _id: sessionId },
    {
      $set: {
        status: 'evaluated'
      }
    }
  );

  await AnalysisJob.updateOne(
    { sessionId },
    {
      $set: {
        status: 'completed'
      }
    }
  );

  return {
    sessionId,
    correctCount,
    wrongCount,
    unansweredCount,
    score,
    totalMarks,
    percentage
  };
}

(async () => {

  try {

    const result =
      await scoreSession(
        workerData.sessionId
      );

    parentPort.postMessage({
      ok: true,
      sessionId:
        workerData.sessionId,
      result
    });

  } catch (err) {

    parentPort.postMessage({
      ok: false,
      sessionId:
        workerData.sessionId,
      error: err.message
    });

  } finally {

    await mongoose
      .disconnect()
      .catch(() => {});

  }

})();