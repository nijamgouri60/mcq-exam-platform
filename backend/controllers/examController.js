const mongoose =
  require('mongoose');

const Exam =
  require('../models/Exam');

const Question =
  require('../models/Question');


// =========================================
// VALIDATE MONGODB ID
// =========================================

function validId(id) {
  return mongoose.isValidObjectId(id);
}


// =========================================
// CREATE EXAM
// =========================================

exports.createExam =
  async (req, res) => {

    try {

      const {
        title,
        description,
        durationMinutes,
        startWindow,
        endWindow
      } = req.body;


      if (
        !title ||
        !durationMinutes
      ) {

        return res.status(400).json({
          message:
            'title and durationMinutes are required.'
        });
      }


      const exam =
        await Exam.create({

          title:
            title.trim(),

          description:
            description
              ? description.trim()
              : null,

          durationMinutes:
            Number(
              durationMinutes
            ),

          /*
           * Marking is fixed:
           *
           * Correct = +4
           * Wrong = -1
           * Unanswered = 0
           */
          negativeMarking: 1,

          totalMarks: 0,

          startWindow:
            startWindow || null,

          endWindow:
            endWindow || null,

          createdBy:
            req.user.id

        });


      return res.status(201).json({

        message:
          'Exam created.',

        examId:
          exam._id

      });

    } catch (err) {

      console.error(
        '[examController.createExam]',
        err
      );

      return res.status(500).json({

        message:
          'Could not create exam.'

      });
    }
  };


// =========================================
// LIST EXAMINER'S EXAMS
// =========================================

exports.listMyExams =
  async (req, res) => {

    try {

      const exams =
        await Exam.find({
          createdBy:
            req.user.id
        })
        .select(
          'title description durationMinutes totalMarks isPublished createdAt'
        )
        .sort({
          createdAt: -1
        })
        .lean();


      const examsWithCount =
        await Promise.all(

          exams.map(
            async exam => {

              const questionCount =
                await Question.countDocuments({
                  examId:
                    exam._id
                });


              return {

                ...exam,

                questionCount,

                /*
                 * New marking:
                 * questions × 4
                 */
                totalMarks:
                  questionCount * 4

              };

            }
          )

        );


      return res.json({

        exams:
          examsWithCount

      });

    } catch (err) {

      console.error(
        '[examController.listMyExams]',
        err
      );

      return res.status(500).json({

        message:
          'Could not fetch exams.'

      });
    }
  };


// =========================================
// GET EXAM FOR MANAGEMENT
// =========================================

exports.getExamForManagement =
  async (req, res) => {

    try {

      const examId =
        req.params.examId;


      if (!validId(examId)) {

        return res.status(400).json({

          message:
            'Invalid exam id.'

        });
      }


      /*
       * IMPORTANT:
       *
       * Only the examiner who created
       * the exam can manage it.
       */
      const exam =
        await Exam.findOne({

          _id:
            examId,

          createdBy:
            req.user.id

        })
        .lean();


      if (!exam) {

        return res.status(404).json({

          message:
            'Exam not found or you do not have permission to manage it.'

        });
      }


      const questions =
        await Question.find({
          examId
        })
        .sort({
          displayOrder: 1,
          _id: 1
        })
        .lean();


      return res.json({

        exam: {

          ...exam,

          totalMarks:
            questions.length * 4

        },

        questions

      });

    } catch (err) {

      console.error(
        '[examController.getExamForManagement]',
        err
      );

      return res.status(500).json({

        message:
          'Could not load exam.'

      });
    }
  };


// =========================================
// UPDATE EXISTING EXAM
// =========================================

exports.updateExam =
  async (req, res) => {

    try {

      const examId =
        req.params.examId;


      if (!validId(examId)) {

        return res.status(400).json({

          message:
            'Invalid exam id.'

        });
      }


      const {
        title,
        description,
        durationMinutes,
        startWindow,
        endWindow
      } = req.body;


      if (
        !title ||
        !durationMinutes
      ) {

        return res.status(400).json({

          message:
            'title and durationMinutes are required.'

        });
      }


      const exam =
        await Exam.findOneAndUpdate(

          {
            _id:
              examId,

            createdBy:
              req.user.id
          },

          {
            $set: {

              title:
                title.trim(),

              description:
                description
                  ? description.trim()
                  : null,

              durationMinutes:
                Number(
                  durationMinutes
                ),

              startWindow:
                startWindow || null,

              endWindow:
                endWindow || null

            }
          },

          {
            new: true
          }

        ).lean();


      if (!exam) {

        return res.status(404).json({

          message:
            'Exam not found or you do not have permission to edit it.'

        });
      }


      return res.json({

        message:
          'Exam updated successfully.',

        exam

      });

    } catch (err) {

      console.error(
        '[examController.updateExam]',
        err
      );

      return res.status(500).json({

        message:
          'Could not update exam.'

      });
    }
  };


// =========================================
// ADD QUESTIONS
// =========================================

exports.addQuestions =
  async (req, res) => {

    try {

      const examId =
        req.params.examId;

      const {
        questions
      } = req.body;


      if (!validId(examId)) {

        return res.status(400).json({

          message:
            'Invalid exam id.'

        });
      }


      if (
        !Array.isArray(
          questions
        ) ||
        questions.length === 0
      ) {

        return res.status(400).json({

          message:
            'questions must be a non-empty array.'

        });
      }


      /*
       * Only the owner can add questions.
       */
      const exam =
        await Exam.findOne({

          _id:
            examId,

          createdBy:
            req.user.id

        });


      if (!exam) {

        return res.status(404).json({

          message:
            'Exam not found or you do not have permission to modify it.'

        });
      }


      /*
       * Find the current highest order.
       */
      const lastQuestion =
        await Question.findOne({
          examId
        })
        .sort({
          displayOrder: -1
        })
        .select(
          'displayOrder'
        )
        .lean();


      let nextOrder =
        lastQuestion
          ? Number(
              lastQuestion.displayOrder
            ) + 1
          : 1;


      const docs =
        questions.map(
          question => {

            const {
              questionText,
              optionA,
              optionB,
              optionC,
              optionD,
              correctOption
            } = question;


            if (
              !questionText ||
              !optionA ||
              !optionB ||
              !optionC ||
              !optionD ||
              !correctOption
            ) {

              throw new Error(
                'Every question requires questionText, optionA, optionB, optionC, optionD and correctOption.'
              );
            }


            const correct =
              String(
                correctOption
              ).toUpperCase();


            if (
              ![
                'A',
                'B',
                'C',
                'D'
              ].includes(correct)
            ) {

              throw new Error(
                'correctOption must be A, B, C or D.'
              );
            }


            const doc = {

              examId,

              questionText:
                questionText.trim(),

              optionA:
                optionA.trim(),

              optionB:
                optionB.trim(),

              optionC:
                optionC.trim(),

              optionD:
                optionD.trim(),

              correctOption:
                correct,

              /*
               * The question model keeps marks,
               * but actual exam scoring is fixed at +4.
               */
              marks: 4,

              displayOrder:
                nextOrder++

            };


            return doc;

          }
        );


      await Question.insertMany(
        docs
      );


      /*
       * Update total marks.
       *
       * 10 questions = 40 marks
       * 15 questions = 60 marks
       */
      const questionCount =
        await Question.countDocuments({
          examId
        });


      await Exam.updateOne(

        {
          _id:
            examId
        },

        {
          $set: {

            totalMarks:
              questionCount * 4

          }
        }

      );


      return res.status(201).json({

        message:
          `${questions.length} question(s) added.`,

        questionCount,

        totalMarks:
          questionCount * 4

      });

    } catch (err) {

      console.error(
        '[examController.addQuestions]',
        err
      );

      return res.status(400).json({

        message:
          err.message ||
          'Could not add questions.'

      });
    }
  };


// =========================================
// PUBLISH / UNPUBLISH
// =========================================

exports.setPublishStatus =
  async (req, res) => {

    try {

      const examId =
        req.params.examId;


      if (!validId(examId)) {

        return res.status(400).json({

          message:
            'Invalid exam id.'

        });
      }


      const exam =
        await Exam.findOne({

          _id:
            examId,

          createdBy:
            req.user.id

        });


      if (!exam) {

        return res.status(404).json({

          message:
            'Exam not found or you do not have permission to modify it.'

        });
      }


      const questionCount =
        await Question.countDocuments({
          examId
        });


      /*
       * Don't allow publishing an empty exam.
       */
      if (
        req.body.isPublished &&
        questionCount === 0
      ) {

        return res.status(400).json({

          message:
            'Add at least one question before publishing the exam.'

        });
      }


      exam.isPublished =
        !!req.body.isPublished;


      exam.totalMarks =
        questionCount * 4;


      await exam.save();


      return res.json({

        message:
          'Exam status updated.',

        isPublished:
          exam.isPublished,

        questionCount,

        totalMarks:
          exam.totalMarks

      });

    } catch (err) {

      console.error(
        '[examController.setPublishStatus]',
        err
      );

      return res.status(500).json({

        message:
          'Could not update exam status.'

      });
    }
  };


// =========================================
// LIST PUBLISHED EXAMS
// =========================================

exports.listExams =
  async (req, res) => {

    try {

      const exams =
        await Exam.find({
          isPublished: true
        })
        .select(
          'title description durationMinutes totalMarks startWindow endWindow'
        )
        .sort({
          createdAt: -1
        })
        .lean();


      const examsWithMarks =
        await Promise.all(

          exams.map(
            async exam => {

              const questionCount =
                await Question.countDocuments({
                  examId:
                    exam._id
                });


              return {

                ...exam,

                questionCount,

                totalMarks:
                  questionCount * 4

              };

            }
          )

        );


      return res.json({

        exams:
          examsWithMarks

      });

    } catch (err) {

      console.error(
        '[examController.listExams]',
        err
      );

      return res.status(500).json({

        message:
          'Could not fetch exams.'

      });
    }
  };


// =========================================
// STUDENT GET EXAM
// =========================================

exports.getExamForAttempt =
  async (req, res) => {

    try {

      const examId =
        req.params.examId;


      if (!validId(examId)) {

        return res.status(400).json({

          message:
            'Invalid exam id.'

        });
      }


      const exam =
        await Exam.findOne({

          _id:
            examId,

          isPublished:
            true

        })
        .select(
          'title description durationMinutes totalMarks'
        )
        .lean();


      if (!exam) {

        return res.status(404).json({

          message:
            'Exam not found or not published.'

        });
      }


      const questions =
        await Question.find({
          examId
        })
        .select(
          '_id questionText optionA optionB optionC optionD marks displayOrder'
        )
        .sort({
          displayOrder: 1
        })
        .lean();


      return res.json({

        exam: {

          ...exam,

          totalMarks:
            questions.length * 4

        },

        questions

      });

    } catch (err) {

      console.error(
        '[examController.getExamForAttempt]',
        err
      );

      return res.status(500).json({

        message:
          'Could not fetch exam.'

      });
    }
  };