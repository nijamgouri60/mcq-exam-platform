(() => {

  // =====================================================
  // AUTH CHECK
  // =====================================================

  if (!API.getToken()) {

    window.location.href =
      'index.html';

    return;

  }


  // =====================================================
  // GET SESSION ID
  // =====================================================

  const params =
    new URLSearchParams(
      window.location.search
    );


  const sessionId =
    params.get(
      'sessionId'
    );


  if (!sessionId) {

    window.location.href =
      'dashboard.html';

    return;

  }


  // =====================================================
  // DOM ELEMENTS
  // =====================================================

  const heading =
    document.getElementById(
      'resultHeading'
    );


  const body =
    document.getElementById(
      'resultBody'
    );


  const reviewControls =
    document.getElementById(
      'reviewControls'
    );


  const reviewAnswersBtn =
    document.getElementById(
      'reviewAnswersBtn'
    );


  const hideAnalysisBtn =
    document.getElementById(
      'hideAnalysisBtn'
    );


  const answerAnalysisCard =
    document.getElementById(
      'answerAnalysisCard'
    );


  const answerAnalysis =
    document.getElementById(
      'answerAnalysis'
    );


  // =====================================================
  // RESULT POLLING
  // =====================================================

  const POLL_INTERVAL_MS =
    2500;


  const MAX_POLLS =
    40;


  let pollCount =
    0;


  // =====================================================
  // POLL RESULT
  // =====================================================

  async function poll() {

    pollCount += 1;


    try {

      const {
        status,
        data
      } =
        await API.getResult(
          sessionId
        );


      // -----------------------------------------------
      // Still processing
      // -----------------------------------------------

      if (
        status === 202
      ) {

        if (
          pollCount >=
          MAX_POLLS
        ) {

          heading.textContent =
            'Still processing';


          body.innerHTML = `

            <p class="error-text">

              This is taking longer than expected.

              Please check back from your
              dashboard in a moment.

            </p>

          `;


          return;

        }


        setTimeout(
          poll,
          POLL_INTERVAL_MS
        );


        return;

      }


      // -----------------------------------------------
      // Result completed
      // -----------------------------------------------

      renderResult(
        data.result
      );


    } catch (err) {

      console.error(
        'Could not load result:',
        err
      );


      heading.textContent =
        'Could not load result';


      body.innerHTML = `

        <p class="error-text">

          ${escapeHtml(
            err.message ||
            'Could not load result.'
          )}

        </p>

      `;

    }

  }


  // =====================================================
  // RENDER RESULT
  // =====================================================

  function renderResult(
    result
  ) {

    if (!result) {

      heading.textContent =
        'Result unavailable';


      body.innerHTML = `

        <p class="error-text">

          No result data was returned.

        </p>

      `;


      return;

    }


    // -----------------------------------------------
    // Support camelCase + snake_case
    // -----------------------------------------------

    const examTitle =
      result.examTitle ??
      result.exam_title ??
      'Exam Result';


    const score =
      Number(
        result.score ??
        0
      );


    const totalMarks =
      Number(
        result.totalMarks ??
        result.total_marks ??
        0
      );


    const percentage =
      Number(
        result.percentage ??
        0
      );


    const correctCount =
      Number(
        result.correctCount ??
        result.correct_count ??
        0
      );


    const wrongCount =
      Number(
        result.wrongCount ??
        result.wrong_count ??
        0
      );


    const unansweredCount =
      Number(
        result.unansweredCount ??
        result.unanswered_count ??
        0
      );


    const timeTakenSeconds =
      result.timeTakenSeconds ??
      result.time_taken_seconds ??
      null;


    // -----------------------------------------------
    // Heading
    // -----------------------------------------------

    heading.textContent =
      examTitle;


    // -----------------------------------------------
    // Time
    // -----------------------------------------------

    let timeTakenText =
      '-';


    if (
      timeTakenSeconds !== null &&
      Number.isFinite(
        Number(
          timeTakenSeconds
        )
      )
    ) {

      const totalSeconds =
        Number(
          timeTakenSeconds
        );


      const minutes =
        Math.floor(
          totalSeconds / 60
        );


      const seconds =
        totalSeconds % 60;


      if (
        minutes > 0
      ) {

        timeTakenText =
          `${minutes} min ${seconds} sec`;

      } else {

        timeTakenText =
          `${seconds} sec`;

      }

    }


    // -----------------------------------------------
    // Render summary
    // -----------------------------------------------

    body.innerHTML = `

      <div class="result-summary">


        <!-- SCORE -->

        <div class="stat-box">

          <div class="value">

            ${score}
            /
            ${totalMarks}

          </div>

          <div class="label">
            Score
          </div>

        </div>


        <!-- PERCENTAGE -->

        <div class="stat-box">

          <div class="value">

            ${percentage}%

          </div>

          <div class="label">
            Percentage
          </div>

        </div>


        <!-- CORRECT -->

        <div class="stat-box">

          <div
            class="value"
            style="
              color:var(--green);
            "
          >

            ${correctCount}

          </div>

          <div class="label">
            Correct
          </div>

        </div>


        <!-- WRONG -->

        <div class="stat-box">

          <div
            class="value"
            style="
              color:var(--red);
            "
          >

            ${wrongCount}

          </div>

          <div class="label">
            Wrong
          </div>

        </div>


        <!-- UNANSWERED -->

        <div class="stat-box">

          <div
            class="value"
            style="
              color:var(--muted);
            "
          >

            ${unansweredCount}

          </div>

          <div class="label">
            Unanswered
          </div>

        </div>


        <!-- TIME -->

        <div class="stat-box">

          <div class="value">

            ${timeTakenText}

          </div>

          <div class="label">
            Time Taken
          </div>

        </div>


      </div>

    `;


    // -----------------------------------------------
    // Show review button
    // -----------------------------------------------

    reviewControls.style.display =
      'block';

  }


  // =====================================================
  // LOAD ANSWER ANALYSIS
  // =====================================================

  async function loadAnswerAnalysis() {

    answerAnalysis.innerHTML = `

      <div class="analysis-loading">

        <div class="analysis-spinner"></div>

        <p>
          Loading your answers...
        </p>

      </div>

    `;


    try {

      const {
        data
      } =
        await API.getAnswerAnalysis(
          sessionId
        );


      if (
        !data ||
        !Array.isArray(
          data.questions
        )
      ) {

        throw new Error(
          'No answer analysis was returned.'
        );

      }


      renderAnswerAnalysis(
        data
      );


    } catch (err) {

      console.error(
        'Could not load answer analysis:',
        err
      );


      answerAnalysis.innerHTML = `

        <div class="analysis-error">

          <p class="error-text">

            ${escapeHtml(
              err.message ||
              'Could not load answer analysis.'
            )}

          </p>

        </div>

      `;

    }

  }


  // =====================================================
  // RENDER ANSWER ANALYSIS
  // =====================================================

  function renderAnswerAnalysis(
    data
  ) {

    const questions =
      data.questions || [];


    if (
      questions.length === 0
    ) {

      answerAnalysis.innerHTML = `

        <p class="hint-text">

          No questions were found for
          this exam.

        </p>

      `;


      return;

    }


    answerAnalysis.innerHTML =
      questions
        .map(
          (
            question,
            index
          ) =>
            renderQuestion(
              question,
              index
            )
        )
        .join('');

  }


  // =====================================================
  // RENDER SINGLE QUESTION
  // =====================================================

  function renderQuestion(
    question,
    index
  ) {

    const status =
      question.status ||
      'unanswered';


    const selectedOption =
      normalizeOption(
        question.selectedOption
      );


    const correctOption =
      normalizeOption(
        question.correctOption
      );


    const options = [

      {
        key: 'A',
        text:
          question.optionA
      },

      {
        key: 'B',
        text:
          question.optionB
      },

      {
        key: 'C',
        text:
          question.optionC
      },

      {
        key: 'D',
        text:
          question.optionD
      }

    ];


    let statusText =
      'Not Answered';


    let statusClass =
      'unanswered';


    let marks =
      0;


    if (
      status === 'correct'
    ) {

      statusText =
        '✓ Correct';

      statusClass =
        'correct';

      marks =
        4;

    } else if (
      status === 'wrong'
    ) {

      statusText =
        '✗ Incorrect';

      statusClass =
        'wrong';

      marks =
        -1;

    }


    const optionsHtml =
      options
        .map(
          option => {

            const key =
              option.key;


            const isSelected =
              selectedOption ===
              key;


            const isCorrect =
              correctOption ===
              key;


            let optionClass =
              'analysis-option';


            /*
             * Correct answer is ALWAYS green.
             */

            if (
              isCorrect
            ) {

              optionClass +=
                ' correct-option';

            }


            /*
             * Student's wrong answer
             * is red.
             */

            if (
              isSelected &&
              !isCorrect
            ) {

              optionClass +=
                ' wrong-option';

            }


            /*
             * Student selected the
             * correct answer.
             */

            if (
              isSelected &&
              isCorrect
            ) {

              optionClass +=
                ' selected-correct';

            }


            let badge =
              '';


            if (
              isSelected &&
              isCorrect
            ) {

              badge = `
                <span
                  class="analysis-badge correct-badge"
                >
                  ✓ Your Answer
                </span>
              `;

            } else if (
              isSelected &&
              !isCorrect
            ) {

              badge = `
                <span
                  class="analysis-badge wrong-badge"
                >
                  ✗ Your Answer
                </span>
              `;

            }


            if (
              isCorrect &&
              !isSelected
            ) {

              badge = `
                <span
                  class="analysis-badge correct-badge"
                >
                  ✓ Correct Answer
                </span>
              `;

            }


            return `

              <div
                class="${optionClass}"
              >

                <div
                  class="analysis-option-letter"
                >
                  ${key}
                </div>


                <div
                  class="analysis-option-text"
                >
                  ${escapeHtml(
                    option.text ?? ''
                  )}
                </div>


                ${badge}

              </div>

            `;

          }
        )
        .join('');


    return `

      <div
        class="
          answer-question-card
          ${statusClass}
        "
      >


        <!-- QUESTION HEADER -->

        <div
          class="answer-question-header"
        >

          <div>

            <div
              class="answer-question-number"
            >
              Question ${index + 1}
            </div>

          </div>


          <div
            class="
              answer-status
              ${statusClass}
            "
          >

            ${statusText}

          </div>

        </div>


        <!-- QUESTION -->

        <div
          class="answer-question-text"
        >

          ${escapeHtml(
            question.questionText ||
            ''
          )}

        </div>


        <!-- OPTIONS -->

        <div
          class="analysis-options"
        >

          ${optionsHtml}

        </div>


        <!-- RESULT FOOTER -->

        <div
          class="answer-question-footer"
        >

          <div>

            ${
              status === 'correct'
                ? `
                  <span
                    class="question-result correct"
                  >
                    Correct answer
                  </span>
                `
                : status === 'wrong'
                  ? `
                    <span
                      class="question-result wrong"
                    >
                      Your answer was incorrect
                    </span>
                  `
                  : `
                    <span
                      class="question-result unanswered"
                    >
                      You did not answer this question
                    </span>
                  `
            }

          </div>


          <div
            class="
              question-marks
              ${statusClass}
            "
          >

            ${
              marks > 0
                ? `+${marks}`
                : marks
            }

            ${
              marks === 1
                ? ' mark'
                : ' marks'
            }

          </div>

        </div>


      </div>

    `;

  }


  // =====================================================
  // NORMALIZE OPTION
  // =====================================================

  function normalizeOption(
    value
  ) {

    if (
      value === null ||
      value === undefined
    ) {

      return null;

    }


    const normalized =
      String(
        value
      )
      .trim()
      .toUpperCase();


    if (
      ['A', 'B', 'C', 'D']
        .includes(
          normalized
        )
    ) {

      return normalized;

    }


    return null;

  }


  // =====================================================
  // ESCAPE HTML
  // =====================================================

  function escapeHtml(
    str
  ) {

    const div =
      document.createElement(
        'div'
      );


    div.textContent =
      str ?? '';


    return div.innerHTML;

  }


  // =====================================================
  // REVIEW BUTTON
  // =====================================================

  reviewAnswersBtn.addEventListener(
    'click',
    async () => {

      answerAnalysisCard.style.display =
        'block';


      reviewAnswersBtn.disabled =
        true;


      await loadAnswerAnalysis();


      reviewAnswersBtn.disabled =
        false;


      answerAnalysisCard.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });

    }
  );


  // =====================================================
  // HIDE ANALYSIS
  // =====================================================

  hideAnalysisBtn.addEventListener(
    'click',
    () => {

      answerAnalysisCard.style.display =
        'none';


      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });

    }
  );


  // =====================================================
  // START
  // =====================================================

  poll();

})();