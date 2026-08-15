const mongoose = require('mongoose');

const ExamSession = require('../models/ExamSession');
const Result = require('../models/Result');
const Exam = require('../models/Exam');
const User = require('../models/User');
const Question = require('../models/Question');
const Answer = require('../models/Answer');


// =====================================================
// GET RESULT BY SESSION
// =====================================================

exports.getResultBySession = async (req, res) => {
  try {

    const { sessionId } =
      req.params;


    if (
      !mongoose.isValidObjectId(
        sessionId
      )
    ) {

      return res.status(400).json({
        message: 'Invalid session id.'
      });

    }


    const session =
      await ExamSession.findOne({
        _id: sessionId,
        userId: req.user.id
      }).lean();


    if (!session) {

      return res.status(404).json({
        message: 'Session not found.'
      });

    }


    /*
     * Result is available only after
     * the worker has completed evaluation.
     */

    if (
      session.status !== 'evaluated'
    ) {

      return res.status(202).json({
        message:
          'Result is still being processed.',
        status:
          session.status
      });

    }


    const result =
      await Result.findOne({
        sessionId
      }).lean();


    if (!result) {

      return res.status(202).json({
        message:
          'Result is still being processed.'
      });

    }


    const exam =
      await Exam.findById(
        result.examId
      )
      .select('title')
      .lean();


    return res.json({

      result: {
        ...result,

        exam_title:
          exam?.title

      }

    });


  } catch (err) {

    console.error(
      '[resultController.getResultBySession]',
      err
    );


    return res.status(500).json({
      message:
        'Could not fetch result.'
    });

  }
};


// =====================================================
// GET MY RESULTS
// =====================================================

exports.getMyResults = async (req, res) => {
  try {

    const results =
      await Result.find({
        userId:
          req.user.id
      })
      .sort({
        processedAt: -1
      })
      .lean();


    const examIds =
      [
        ...new Set(
          results.map(
            r =>
              r.examId.toString()
          )
        )
      ];


    const exams =
      await Exam.find({
        _id: {
          $in:
            examIds
        }
      })
      .select('title')
      .lean();


    const titles =
      new Map(
        exams.map(
          e => [
            e._id.toString(),
            e.title
          ]
        )
      );


    return res.json({

      results:
        results.map(
          r => ({

            ...r,

            exam_title:
              titles.get(
                r.examId.toString()
              ) ||
              'Unknown exam'

          })
        )

    });


  } catch (err) {

    console.error(
      '[resultController.getMyResults]',
      err
    );


    return res.status(500).json({
      message:
        'Could not fetch results.'
    });

  }
};


// =====================================================
// GET EXAM ANALYTICS
// =====================================================

exports.getExamAnalytics = async (
  req,
  res
) => {

  try {

    const { examId } =
      req.params;


    if (
      !mongoose.isValidObjectId(
        examId
      )
    ) {

      return res.status(400).json({
        message:
          'Invalid exam id.'
      });

    }


    const objectId =
      new mongoose.Types.ObjectId(
        examId
      );


    const [summary] =
      await Result.aggregate([

        {
          $match: {
            examId:
              objectId
          }
        },

        {
          $group: {

            _id: null,

            attempts: {
              $sum: 1
            },

            avg_percentage: {
              $avg:
                '$percentage'
            },

            max_percentage: {
              $max:
                '$percentage'
            },

            min_percentage: {
              $min:
                '$percentage'
            }

          }
        },

        {
          $project: {

            _id: 0,

            attempts: 1,

            avg_percentage: 1,

            max_percentage: 1,

            min_percentage: 1

          }
        }

      ]);


    const leaderboard =
      await Result.find({
        examId
      })
      .sort({
        percentage: -1
      })
      .limit(50)
      .lean();


    const userIds =
      [
        ...new Set(
          leaderboard.map(
            r =>
              r.userId.toString()
          )
        )
      ];


    const users =
      await User.find({
        _id: {
          $in:
            userIds
        }
      })
      .select(
        'name rollNumber'
      )
      .lean();


    const userMap =
      new Map(
        users.map(
          u => [
            u._id.toString(),
            u
          ]
        )
      );


    return res.json({

      summary:
        summary || {

          attempts: 0,

          avg_percentage: 0,

          max_percentage: 0,

          min_percentage: 0

        },


      leaderboard:
        leaderboard.map(
          r => {

            const u =
              userMap.get(
                r.userId.toString()
              ) || {};


            return {

              name:
                u.name,

              roll_number:
                u.rollNumber,

              score:
                r.score,

              total_marks:
                r.totalMarks,

              percentage:
                r.percentage,

              processed_at:
                r.processedAt

            };

          }
        )

    });


  } catch (err) {

    console.error(
      '[resultController.getExamAnalytics]',
      err
    );


    return res.status(500).json({
      message:
        'Could not fetch analytics.'
    });

  }

};


// =====================================================
// GET STUDENT ANSWER ANALYSIS
// =====================================================
//
// This endpoint is used AFTER an exam is submitted.
//
// It returns:
// - Question
// - All four options
// - Student's selected answer
// - Correct answer
// - Correct / wrong / unanswered status
// - Marks obtained for that question
//
// =====================================================

exports.getAnswerAnalysis = async (
  req,
  res
) => {

  try {

    const { sessionId } =
      req.params;


    // -------------------------------------------------
    // Validate session ID
    // -------------------------------------------------

    if (
      !mongoose.isValidObjectId(
        sessionId
      )
    ) {

      return res.status(400).json({

        message:
          'Invalid session id.'

      });

    }


    // -------------------------------------------------
    // Make sure this session belongs to
    // the logged-in student
    // -------------------------------------------------

    const session =
      await ExamSession.findOne({

        _id:
          sessionId,

        userId:
          req.user.id

      }).lean();


    if (!session) {

      return res.status(404).json({

        message:
          'Session not found.'

      });

    }


    // -------------------------------------------------
    // Only allow analysis after evaluation
    // -------------------------------------------------

    if (
      session.status !==
      'evaluated'
    ) {

      return res.status(409).json({

        message:
          'Answer analysis is available after the exam has been evaluated.'

      });

    }


    // -------------------------------------------------
    // Get exam information
    // -------------------------------------------------

    const exam =
      await Exam.findById(
        session.examId
      )
      .select(
        'title durationMinutes totalMarks'
      )
      .lean();


    if (!exam) {

      return res.status(404).json({

        message:
          'Exam not found.'

      });

    }


    // -------------------------------------------------
    // Get all questions belonging to this exam
    // -------------------------------------------------

    const questions =
      await Question.find({

        examId:
          session.examId

      })
      .sort({

        displayOrder:
          1

      })
      .lean();


    // -------------------------------------------------
    // Get student's answers for THIS session only
    // -------------------------------------------------

    const answers =
      await Answer.find({

        sessionId

      }).lean();


    // -------------------------------------------------
    // Create answer lookup map
    // -------------------------------------------------

    const answerMap =
      new Map(

        answers.map(
          answer => [

            answer.questionId.toString(),

            answer

          ]
        )

      );


    // -------------------------------------------------
    // Build detailed question analysis
    // -------------------------------------------------

    const analysis =
      questions.map(
        question => {

          const answer =
            answerMap.get(

              question._id.toString()

            );


          // Student's answer

          const selectedOption =
            answer?.selectedOption ||
            null;


          // Correct answer from database

          const correctOption =
            question.correctOption;


          // ------------------------------------------------
          // Determine status
          // ------------------------------------------------

          let status =
            'unanswered';


          if (
            selectedOption
          ) {

            if (

              String(
                selectedOption
              ).toUpperCase() ===

              String(
                correctOption
              ).toUpperCase()

            ) {

              status =
                'correct';

            } else {

              status =
                'wrong';

            }

          }


          // ------------------------------------------------
          // Marks
          //
          // Correct     = +4
          // Wrong       = -1
          // Unanswered  = 0
          // ------------------------------------------------

          let marks = 0;


          if (
            status ===
            'correct'
          ) {

            marks = 4;

          } else if (
            status ===
            'wrong'
          ) {

            marks = -1;

          }


          // ------------------------------------------------
          // Return complete question information
          // ------------------------------------------------

          return {

            questionId:
              question._id,

            displayOrder:
              question.displayOrder,

            questionText:
              question.questionText,

            optionA:
              question.optionA,

            optionB:
              question.optionB,

            optionC:
              question.optionC,

            optionD:
              question.optionD,

            selectedOption:
              selectedOption,

            correctOption:
              correctOption,

            status:
              status,

            marks:
              marks

          };

        }
      );


    // -------------------------------------------------
    // Return response
    // -------------------------------------------------

    return res.json({

      examTitle:
        exam.title,

      durationMinutes:
        exam.durationMinutes,

      totalMarks:
        exam.totalMarks,

      questions:
        analysis

    });


  } catch (err) {

    console.error(
      '[resultController.getAnswerAnalysis]',
      err
    );


    return res.status(500).json({

      message:
        'Could not load answer analysis.'

    });

  }

};