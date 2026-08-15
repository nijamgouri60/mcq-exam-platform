(() => {
  // =========================================================
  // AUTH CHECK
  // =========================================================

  if (!API.getToken()) {
    window.location.href = 'index.html';
    return;
  }


  // =========================================================
  // GET EXAM ID
  // =========================================================

  const params =
    new URLSearchParams(
      window.location.search
    );

  const examId =
    params.get('examId');


  if (!examId) {

    alert(
      'Invalid exam details.'
    );

    window.location.href =
      'dashboard.html';

    return;
  }


  // =========================================================
  // GLOBAL VARIABLES
  // =========================================================

  let exam = null;

  let questions = [];

  let sessionId = null;

  let statusMap = {};

  let currentIndex = 0;


  // =========================================================
  // TIMER VARIABLES
  // =========================================================

  let deadline = null;

  let timerInterval = null;

  let submitting = false;


  // =========================================================
  // OPTION SHUFFLING
  // =========================================================

  /*
   * true only when a completely NEW session is created.
   *
   * false when an existing in-progress session is resumed.
   */
  let shuffleOptionsForSession = false;


  /*
   * Stores the random option order for each question.
   *
   * Example:
   *
   * {
   *   "questionId1": ["C", "A", "D", "B"],
   *   "questionId2": ["B", "D", "A", "C"]
   * }
   */
  let shuffledOptionsByQuestion = {};


  // =========================================================
  // DOM ELEMENTS
  // =========================================================

  const examTitleEl =
    document.getElementById(
      'examTitle'
    );


  const timerEl =
    document.getElementById(
      'timerDisplay'
    );


  const questionIndexLabel =
    document.getElementById(
      'questionIndexLabel'
    );


  const questionMarksLabel =
    document.getElementById(
      'questionMarksLabel'
    );


  const questionTextEl =
    document.getElementById(
      'questionText'
    );


  const optionsContainer =
    document.getElementById(
      'optionsContainer'
    );


  const paletteGrid =
    document.getElementById(
      'paletteGrid'
    );


  // =========================================================
  // INITIALIZE EXAM
  // =========================================================

  async function init() {

    try {

      // -------------------------------------------------------
      // Load exam and questions
      // -------------------------------------------------------

      const examResp =
        await API.getExamForAttempt(
          examId
        );


      exam =
        examResp.data.exam;


      questions =
        examResp.data.questions || [];


      if (
        !exam ||
        !exam._id
      ) {

        throw new Error(
          'Invalid exam details.'
        );

      }


      if (
        questions.length === 0
      ) {

        throw new Error(
          'This exam does not contain any questions.'
        );

      }


      // -------------------------------------------------------
      // Start or resume session
      // -------------------------------------------------------

      const sessionResp =
        await API.startSession(
          examId
        );


      sessionId =
        sessionResp.data.sessionId;


      if (!sessionId) {

        throw new Error(
          'Could not create exam session.'
        );

      }


      // =====================================================
      // OPTION SHUFFLING
      // =====================================================

      /*
       * API returns:
       *
       * resumed: false
       *
       * when this is a NEW attempt.
       *
       * API returns:
       *
       * resumed: true
       *
       * when an existing in-progress session is resumed.
       */

      shuffleOptionsForSession =
        sessionResp.data.resumed !== true;


      /*
       * Create/load option order.
       */
      loadOrCreateOptionShuffle();


      // -------------------------------------------------------
      // Start time
      // -------------------------------------------------------

      const startTime =
        new Date(
          sessionResp.data.startTime ||
          Date.now()
        );


      // -------------------------------------------------------
      // Duration
      // -------------------------------------------------------

      const durationMinutes =
        Number(
          exam.durationMinutes
        );


      if (
        !Number.isFinite(
          durationMinutes
        ) ||
        durationMinutes <= 0
      ) {

        throw new Error(
          'Invalid exam duration.'
        );

      }


      // -------------------------------------------------------
      // Calculate deadline
      // -------------------------------------------------------

      deadline =
        new Date(
          startTime.getTime() +
          durationMinutes *
            60 *
            1000
        );


      // -------------------------------------------------------
      // Display exam title
      // -------------------------------------------------------

      examTitleEl.textContent =
        exam.title;


      // -------------------------------------------------------
      // Load saved answer/status information
      // -------------------------------------------------------

      await refreshStatus();


      // -------------------------------------------------------
      // Render question palette
      // -------------------------------------------------------

      renderPalette();


      // -------------------------------------------------------
      // Show first question
      // -------------------------------------------------------

      renderQuestion(0);


      // -------------------------------------------------------
      // Start timer
      // -------------------------------------------------------

      startTimer();


    } catch (err) {

      console.error(
        'Exam initialization failed:',
        err
      );


      alert(
        err.message ||
        'Could not load exam.'
      );


      window.location.href =
        'dashboard.html';

    }

  }


  // =========================================================
  // LOAD SESSION STATUS
  // =========================================================

  async function refreshStatus() {

    const { data } =
      await API.getSessionStatus(
        sessionId
      );


    statusMap = {};


    (data.questions || [])
      .forEach((q) => {

        const questionId =
          q.question_id ||
          q.questionId;


        if (!questionId) {
          return;
        }


        statusMap[
          String(questionId)
        ] = {

          status:
            q.status ||
            'not_visited',

          selectedOption:
            q.selected_option ||
            q.selectedOption ||
            null

        };

      });

  }


  // =========================================================
  // TIMER
  // =========================================================

  function startTimer() {

    updateTimerDisplay();


    timerInterval =
      setInterval(
        () => {

          const remainingMs =
            deadline -
            new Date();


          if (
            remainingMs <= 0
          ) {

            clearInterval(
              timerInterval
            );


            timerEl.textContent =
              '00:00';


            autoSubmit();

            return;
          }


          updateTimerDisplay();

        },
        1000
      );

  }


  // =========================================================
  // UPDATE TIMER DISPLAY
  // =========================================================

  function updateTimerDisplay() {

    const remainingMs =
      Math.max(
        0,
        deadline -
        new Date()
      );


    const totalSeconds =
      Math.floor(
        remainingMs / 1000
      );


    const h =
      Math.floor(
        totalSeconds /
        3600
      );


    const m =
      Math.floor(
        (
          totalSeconds %
          3600
        ) / 60
      );


    const s =
      totalSeconds %
      60;


    const pad =
      (n) =>
        String(n)
          .padStart(
            2,
            '0'
          );


    timerEl.textContent =
      h > 0
        ? `${pad(h)}:${pad(m)}:${pad(s)}`
        : `${pad(m)}:${pad(s)}`;


    /*
     * Last 60 seconds:
     * show timer in red.
     */

    if (
      totalSeconds <= 60
    ) {

      timerEl.style.color =
        'var(--red)';

    }

  }


  // =========================================================
  // GET QUESTION ID
  // =========================================================

  function getQuestionId(q) {

    return String(
      q._id ||
      q.id
    );

  }


  // =========================================================
  // SHUFFLE ARRAY
  // =========================================================

  function shuffleArray(array) {

    const copy =
      [...array];


    /*
     * Fisher-Yates shuffle.
     */

    for (
      let i =
        copy.length - 1;

      i > 0;

      i--
    ) {

      const j =
        Math.floor(
          Math.random() *
          (i + 1)
        );


      [
        copy[i],
        copy[j]
      ] =
      [
        copy[j],
        copy[i]
      ];

    }


    return copy;

  }


  // =========================================================
  // LOAD OR CREATE OPTION SHUFFLE
  // =========================================================

  function loadOrCreateOptionShuffle() {

    if (!sessionId) {
      return;
    }


    /*
     * Each session gets its own localStorage key.
     *
     * Example:
     *
     * mcq_option_order_68abc123
     */
    const storageKey =
      `mcq_option_order_${sessionId}`;


    // -------------------------------------------------------
    // Try to load previously saved option order
    // -------------------------------------------------------

    try {

      const stored =
        localStorage.getItem(
          storageKey
        );


      if (stored) {

        shuffledOptionsByQuestion =
          JSON.parse(
            stored
          );


        return;

      }

    } catch (err) {

      console.warn(
        'Could not read saved option order:',
        err
      );

    }


    // -------------------------------------------------------
    // Existing session without saved shuffle
    // -------------------------------------------------------

    /*
     * If this is an old/resumed session and there is
     * no saved shuffle, keep the original order.
     *
     * This prevents the options from unexpectedly moving
     * when a student resumes an existing attempt.
     */

    if (
      !shuffleOptionsForSession
    ) {

      shuffledOptionsByQuestion =
        {};

      return;

    }


    // -------------------------------------------------------
    // NEW SESSION
    // -------------------------------------------------------

    shuffledOptionsByQuestion =
      {};


    questions.forEach(
      (question) => {

        const questionId =
          getQuestionId(
            question
          );


        /*
         * Original database keys.
         *
         * These are what the backend understands.
         */

        shuffledOptionsByQuestion[
          questionId
        ] =
          shuffleArray([
            'A',
            'B',
            'C',
            'D'
          ]);

      }
    );


    // -------------------------------------------------------
    // Save order for this session
    // -------------------------------------------------------

    try {

      localStorage.setItem(
        storageKey,

        JSON.stringify(
          shuffledOptionsByQuestion
        )
      );


    } catch (err) {

      console.warn(
        'Could not save option order:',
        err
      );

    }

  }


  // =========================================================
  // GET DISPLAYED OPTIONS
  // =========================================================

  function getDisplayedOptions(q) {

    const questionId =
      getQuestionId(q);


    /*
     * Original options from database.
     */

    const originalOptions = {

      A:
        q.optionA,

      B:
        q.optionB,

      C:
        q.optionC,

      D:
        q.optionD

    };


    /*
     * Get random order for this question.
     *
     * Example:
     *
     * ["C", "A", "D", "B"]
     *
     */

    const order =
      shuffledOptionsByQuestion[
        questionId
      ] || [
        'A',
        'B',
        'C',
        'D'
      ];


    /*
     * Convert the original order into
     * what the student sees.
     *
     * Example:
     *
     * display:
     *
     * A. optionC
     * B. optionA
     * C. optionD
     * D. optionB
     *
     * But internally:
     *
     * A -> original C
     * B -> original A
     * C -> original D
     * D -> original B
     *
     * Therefore the backend still receives
     * the original database key.
     */

    return order.map(
      (
        originalKey,
        index
      ) => {

        return {

          displayKey:
            [
              'A',
              'B',
              'C',
              'D'
            ][index],

          originalKey:

            originalKey,

          text:

            originalOptions[
              originalKey
            ]

        };

      }
    );

  }


  // =========================================================
  // RENDER QUESTION PALETTE
  // =========================================================

  function renderPalette() {

    paletteGrid.innerHTML =
      questions
        .map(
          (
            q,
            idx
          ) => {

            const questionId =
              getQuestionId(
                q
              );


            const st =
              statusMap[
                questionId
              ]?.status ||
              'not_visited';


            return `

              <button
                class="palette-btn ${st} ${
                  idx === currentIndex
                    ? 'current'
                    : ''
                }"

                data-index="${idx}"
              >

                ${idx + 1}

              </button>

            `;

          }
        )
        .join('');


    paletteGrid
      .querySelectorAll(
        '.palette-btn'
      )
      .forEach(
        (btn) => {

          btn.addEventListener(
            'click',
            () => {

              const idx =
                Number(
                  btn.dataset.index
                );


              goToQuestion(
                idx
              );

            }
          );

        }
      );

  }


  // =========================================================
  // RENDER QUESTION
  // =========================================================

  function renderQuestion(
    idx
  ) {

    currentIndex =
      idx;


    const q =
      questions[idx];


    if (!q) {
      return;
    }


    const questionId =
      getQuestionId(q);


    const st =
      statusMap[
        questionId
      ] ||
      {

        status:
          'not_visited',

        selectedOption:
          null

      };


    /*
     * If the question has never been visited,
     * mark it as not answered when opened.
     */

    if (
      st.status ===
      'not_visited'
    ) {

      st.status =
        'not_answered';


      statusMap[
        questionId
      ] =
        st;

    }


    // -------------------------------------------------------
    // Question number
    // -------------------------------------------------------

    questionIndexLabel.textContent =
      `Question ${
        idx + 1
      } of ${
        questions.length
      }`;


    // -------------------------------------------------------
    // Fixed marking scheme
    // -------------------------------------------------------

    /*
     * Correct = +4
     * Wrong = -1
     * Unanswered = 0
     */

    const marks =
      4;


    questionMarksLabel.textContent =
      `${marks} marks`;


    // -------------------------------------------------------
    // Question text
    // -------------------------------------------------------

    questionTextEl.textContent =
      q.questionText ||
      '';


    // =======================================================
    // GET SHUFFLED OPTIONS
    // =======================================================

    const options =
      getDisplayedOptions(
        q
      );


    // =======================================================
    // RENDER OPTIONS
    // =======================================================

    optionsContainer.innerHTML =
      options
        .map(
          (opt) => `

            <label

              class="option-row ${
                st.selectedOption ===
                opt.originalKey
                  ? 'selected'
                  : ''
              }"

              data-key="${
                opt.originalKey
              }"

            >

              <input

                type="radio"

                name="option"

                value="${
                  opt.originalKey
                }"

                ${
                  st.selectedOption ===
                  opt.originalKey
                    ? 'checked'
                    : ''
                }

              />

              <span>

                <strong>
                  ${opt.displayKey}.
                </strong>

                ${
                  escapeHtml(
                    opt.text
                  )
                }

              </span>

            </label>

          `
        )
        .join('');


    // =======================================================
    // OPTION CLICK HANDLERS
    // =======================================================

    optionsContainer
      .querySelectorAll(
        '.option-row'
      )
      .forEach(
        (row) => {

          row.addEventListener(
            'click',
            () => {

              /*
               * IMPORTANT:
               *
               * dataset.key contains the
               * ORIGINAL database option.
               *
               * Therefore if the displayed
               * option is:
               *
               * A. Database C
               *
               * clicking it stores:
               *
               * C
               *
               * not A.
               */

              const key =
                row.dataset.key;


              statusMap[
                questionId
              ]
                .selectedOption =
                  key;


              // Remove selection from all rows

              optionsContainer
                .querySelectorAll(
                  '.option-row'
                )
                .forEach(
                  (r) =>
                    r.classList.remove(
                      'selected'
                    )
                );


              // Highlight selected row

              row.classList.add(
                'selected'
              );


              // Check radio button

              const input =
                row.querySelector(
                  'input'
                );


              if (input) {

                input.checked =
                  true;

              }

            }
          );

        }
      );


    // -------------------------------------------------------
    // Refresh palette
    // -------------------------------------------------------

    renderPalette();

  }


  // =========================================================
  // SAVE CURRENT ANSWER
  // =========================================================

  async function persistCurrentAnswer(
    markForReview
  ) {

    const q =
      questions[
        currentIndex
      ];


    if (
      !q ||
      !sessionId
    ) {

      return;

    }


    const questionId =
      getQuestionId(
        q
      );


    const st =
      statusMap[
        questionId
      ];


    if (!st) {
      return;
    }


    /*
     * selectedOption is always the ORIGINAL
     * database option key.
     *
     * Example:
     *
     * Student sees:
     *
     * A. 40
     * B. 20
     * C. 10
     * D. 30
     *
     * Database:
     *
     * A = 10
     * B = 20
     * C = 30
     * D = 40
     *
     * If student clicks A (40),
     * selectedOption becomes C.
     */

    const selectedOption =
      st.selectedOption ||
      null;


    const shouldMark =
      markForReview !==
      undefined

        ? markForReview

        : (
            st.status ===
              'marked' ||

            st.status ===
              'answered_marked'
          );


    try {

      const { data } =
        await API.saveAnswer(

          sessionId,

          {

            questionId,

            selectedOption,

            markForReview:
              shouldMark

          }

        );


      statusMap[
        questionId
      ]
        .status =
          data.status;


    } catch (err) {

      console.error(
        'Autosave failed:',
        err.message
      );

    }

  }


  // =========================================================
  // GO TO QUESTION
  // =========================================================

  async function goToQuestion(
    idx
  ) {

    await persistCurrentAnswer();


    if (
      idx >= 0 &&
      idx <
        questions.length
    ) {

      renderQuestion(
        idx
      );

    }

  }


  // =========================================================
  // SAVE & NEXT
  // =========================================================

  document
    .getElementById(
      'saveNextBtn'
    )
    .addEventListener(
      'click',
      async () => {

        await persistCurrentAnswer(
          false
        );


        if (
          currentIndex <
          questions.length - 1
        ) {

          await goToQuestion(
            currentIndex + 1
          );

        } else {

          renderPalette();

        }

      }
    );


  // =========================================================
  // MARK FOR REVIEW
  // =========================================================

  document
    .getElementById(
      'markReviewBtn'
    )
    .addEventListener(
      'click',
      async () => {

        await persistCurrentAnswer(
          true
        );


        if (
          currentIndex <
          questions.length - 1
        ) {

          await goToQuestion(
            currentIndex + 1
          );

        } else {

          renderPalette();

        }

      }
    );


  // =========================================================
  // CLEAR ANSWER
  // =========================================================

  document
    .getElementById(
      'clearBtn'
    )
    .addEventListener(
      'click',
      async () => {

        const q =
          questions[
            currentIndex
          ];


        const questionId =
          getQuestionId(
            q
          );


        statusMap[
          questionId
        ]
          .selectedOption =
            null;


        await persistCurrentAnswer(
          false
        );


        renderQuestion(
          currentIndex
        );

      }
    );


  // =========================================================
  // PREVIOUS QUESTION
  // =========================================================

  document
    .getElementById(
      'prevBtn'
    )
    .addEventListener(
      'click',
      async () => {

        if (
          currentIndex > 0
        ) {

          await goToQuestion(
            currentIndex - 1
          );

        }

      }
    );


  // =========================================================
  // SUBMIT BUTTON
  // =========================================================

  document
    .getElementById(
      'submitExamBtn'
    )
    .addEventListener(
      'click',
      async () => {

        if (
          confirm(
            'Are you sure you want to submit the exam? This cannot be undone.'
          )
        ) {

          await persistCurrentAnswer();


          await submitExam(
            false
          );

        }

      }
    );


  // =========================================================
  // AUTO SUBMIT
  // =========================================================

  async function autoSubmit() {

    if (submitting) {
      return;
    }


    alert(
      'Time is up. Your exam will be submitted automatically.'
    );


    await persistCurrentAnswer();


    await submitExam(
      true
    );

  }


  // =========================================================
  // SUBMIT EXAM
  // =========================================================

  async function submitExam(
    autoSubmitted
  ) {

    if (submitting) {
      return;
    }


    submitting =
      true;


    clearInterval(
      timerInterval
    );


    try {

      await API.submitSession(

        sessionId,

        {
          autoSubmitted
        }

      );


      /*
       * Go to result page.
       */

      window.location.href =
        `results.html?sessionId=${
          encodeURIComponent(
            sessionId
          )
        }`;


    } catch (err) {

      alert(
        err.message
      );


      submitting =
        false;

    }

  }


  // =========================================================
  // ESCAPE HTML
  // =========================================================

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


  // =========================================================
  // PREVENT ACCIDENTAL PAGE EXIT
  // =========================================================

  window.addEventListener(
    'beforeunload',
    (e) => {

      if (!submitting) {

        e.preventDefault();

        e.returnValue =
          '';

      }

    }
  );


  // =========================================================
  // START
  // =========================================================

  init();

})();