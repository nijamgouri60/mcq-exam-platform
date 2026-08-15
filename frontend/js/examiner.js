(() => {

  // =========================================
  // AUTHENTICATION
  // =========================================

  if (!API.getToken()) {
    window.location.href = 'index.html';
    return;
  }

  const user = API.getUser();

  if (
    user.role !== 'examiner' &&
    user.role !== 'admin'
  ) {

    alert(
      'Only examiner/admin accounts can access this page.'
    );

    window.location.href =
      'dashboard.html';

    return;
  }


  // =========================================
  // DOM ELEMENTS
  // =========================================

  const userLabel =
    document.getElementById(
      'userLabel'
    );

  const logoutBtn =
    document.getElementById(
      'logoutBtn'
    );

  const examForm =
    document.getElementById(
      'examForm'
    );

  const examTitle =
    document.getElementById(
      'examTitle'
    );

  const examDescription =
    document.getElementById(
      'examDescription'
    );

  const examDuration =
    document.getElementById(
      'examDuration'
    );

  const examSubmitBtn =
    document.getElementById(
      'examSubmitBtn'
    );

  const examFormError =
    document.getElementById(
      'examFormError'
    );

  const myExamsList =
    document.getElementById(
      'myExamsList'
    );

  const questionsCard =
    document.getElementById(
      'questionsCard'
    );

  const questionsList =
    document.getElementById(
      'questionsList'
    );

  const questionCount =
    document.getElementById(
      'questionCount'
    );

  const questionForm =
    document.getElementById(
      'questionForm'
    );

  const questionFormError =
    document.getElementById(
      'questionFormError'
    );

  const pageTitle =
    document.getElementById(
      'pageTitle'
    );

  const pageDescription =
    document.getElementById(
      'pageDescription'
    );

  const backToExamsBtn =
    document.getElementById(
      'backToExamsBtn'
    );

  const examListCard =
    document.getElementById(
      'examListCard'
    );

  const analyticsExamSelect =
    document.getElementById(
      'analyticsExamSelect'
    );

  const analyticsResult =
    document.getElementById(
      'analyticsResult'
    );


  // =========================================
  // USER LABEL
  // =========================================

  userLabel.textContent =
    `${user.name} (${user.role})`;


  // =========================================
  // LOGOUT
  // =========================================

  logoutBtn.addEventListener(
    'click',
    async () => {

      try {
        await API.logout();
      } catch (err) {
        console.log(
          'Logout failed:',
          err.message
        );
      }

      API.setToken(null);
      API.setUser(null);

      window.location.href =
        'index.html';
    }
  );


  // =========================================
  // GET EXAM ID FROM URL
  // =========================================

  const params =
    new URLSearchParams(
      window.location.search
    );

  const editingExamId =
    params.get('examId');


  // =========================================
  // SMALL API HELPER
  // =========================================

  const BASE_URL =
    window.MCQ_API_BASE_URL ||
    'http://localhost:5000/api';

  async function request(
    path,
    options = {}
  ) {

    const headers = {
      'Content-Type':
        'application/json'
    };

    const token =
      API.getToken();

    if (token) {
      headers.Authorization =
        `Bearer ${token}`;
    }

    const response =
      await fetch(
        `${BASE_URL}${path}`,
        {
          ...options,
          headers
        }
      );

    let data = null;

    try {
      data =
        await response.json();
    } catch (e) {
      data = null;
    }

    if (!response.ok) {

      throw new Error(
        data?.message ||
        `Request failed (${response.status})`
      );
    }

    return data;
  }


  // =========================================
  // LOAD ALL EXAMS
  // =========================================

  async function loadMyExams() {

    try {

      const data =
        await request(
          '/exams/mine'
        );

      const exams =
        data.exams || [];


      // ---------------------------------------
      // Analytics dropdown
      // ---------------------------------------

      analyticsExamSelect.innerHTML =
        exams.length
          ? exams.map(
              exam => `
                <option
                  value="${exam._id}"
                >
                  ${escapeHtml(
                    exam.title
                  )}
                </option>
              `
            ).join('')
          : `
              <option value="">
                No exams yet
              </option>
            `;


      // ---------------------------------------
      // No exams
      // ---------------------------------------

      if (exams.length === 0) {

        myExamsList.innerHTML = `
          <p class="hint-text">
            You have not created any exams yet.
          </p>
        `;

        return;
      }


      // ---------------------------------------
      // Exam list
      // ---------------------------------------

      myExamsList.innerHTML = `

        <table class="data-table">

          <thead>

            <tr>
              <th>Title</th>
              <th>Duration</th>
              <th>Questions</th>
              <th>Marks</th>
              <th>Status</th>
              <th>Action</th>
            </tr>

          </thead>

          <tbody>

            ${exams.map(
              exam => `

              <tr>

                <td>
                  ${escapeHtml(
                    exam.title
                  )}
                </td>

                <td>
                  ${exam.durationMinutes}
                  min
                </td>

                <td>
                  ${exam.questionCount ?? 0}
                </td>

                <td>
                  ${
                    (exam.questionCount ?? 0) * 4
                  }
                </td>

                <td>

                  ${
                    exam.isPublished
                      ? `
                        <span
                          class="badge marks"
                        >
                          Published
                        </span>
                      `
                      : `
                        <span
                          class="badge duration"
                        >
                          Draft
                        </span>
                      `
                  }

                </td>

                <td>

                  <div
                    style="
                      display:flex;
                      gap:7px;
                      flex-wrap:wrap;
                    "
                  >

                    <button
                      class="btn secondary"
                      onclick="
                        manageExam(
                          '${exam._id}'
                        )
                      "
                    >
                      Manage
                    </button>

                    <button
                      class="btn"
                      onclick="
                        togglePublish(
                          '${exam._id}',
                          ${!exam.isPublished}
                        )
                      "
                    >
                      ${
                        exam.isPublished
                          ? 'Unpublish'
                          : 'Publish'
                      }
                    </button>

                  </div>

                </td>

              </tr>

            `
            ).join('')}

          </tbody>

        </table>
      `;

    } catch (err) {

      console.error(
        'Could not load exams:',
        err
      );

      myExamsList.innerHTML = `
        <p class="error-text">
          ${escapeHtml(
            err.message
          )}
        </p>
      `;
    }
  }


  // =========================================
  // MANAGE EXISTING EXAM
  // =========================================

  window.manageExam =
    (examId) => {

      if (
        !examId ||
        examId === 'undefined'
      ) {

        alert(
          'Invalid exam ID.'
        );

        return;
      }

      window.location.href =
        `examiner.html?examId=${
          encodeURIComponent(
            examId
          )
        }`;
    };


  // =========================================
  // LOAD EXISTING EXAM
  // =========================================

  async function loadExistingExam() {

    if (!editingExamId) {
      return;
    }

    try {

      const data =
        await request(
          `/exams/${editingExamId}/manage`
        );

      const exam =
        data.exam;

      const questions =
        data.questions || [];


      // ---------------------------------------
      // Change page to Edit mode
      // ---------------------------------------

      pageTitle.textContent =
        'Manage Existing Exam';

      pageDescription.textContent =
        'Edit this exam and manage its questions.';

      examSubmitBtn.textContent =
        'Save Exam Changes';

      backToExamsBtn.style.display =
        'inline-flex';


      // ---------------------------------------
      // Fill existing exam data
      // ---------------------------------------

      examTitle.value =
        exam.title || '';

      examDescription.value =
        exam.description || '';

      examDuration.value =
        exam.durationMinutes || 30;


      // ---------------------------------------
      // Show question section
      // ---------------------------------------

      questionsCard.style.display =
        'block';


      // ---------------------------------------
      // Hide exam list while editing
      // ---------------------------------------

      examListCard.style.display =
        'none';


      // ---------------------------------------
      // Render questions
      // ---------------------------------------

      renderQuestions(
        questions
      );

    } catch (err) {

  console.error(
    'Could not load exam:',
    err
  );

  alert(
    'Could not load existing exam: ' +
    (err.message || 'Unknown error')
  );

  /*
   * DO NOT redirect to examiner.html here.
   *
   * Keeping the examId in the URL lets us
   * see and fix the actual API problem.
   */
   } 
  }


  // =========================================
  // SAVE / UPDATE EXAM
  // =========================================

  examForm.addEventListener(
    'submit',
    async (event) => {

      event.preventDefault();

      examFormError.textContent =
        '';

      const payload = {

        title:
          examTitle.value.trim(),

        description:
          examDescription.value.trim(),

        durationMinutes:
          Number(
            examDuration.value
          )

      };


      try {

        // -------------------------------------
        // CREATE NEW EXAM
        // -------------------------------------

        if (!editingExamId) {

          await request(
            '/exams',
            {
              method: 'POST',
              body:
                JSON.stringify(
                  payload
                )
            }
          );

          alert(
            'Exam created successfully.'
          );

          examForm.reset();

          examDuration.value =
            30;

          await loadMyExams();

          return;
        }


        // -------------------------------------
        // UPDATE EXISTING EXAM
        // -------------------------------------

        await request(
          `/exams/${editingExamId}`,
          {
            method: 'PATCH',
            body:
              JSON.stringify(
                payload
              )
          }
        );

        alert(
          'Exam updated successfully.'
        );

        await loadExistingExam();

      } catch (err) {

        console.error(
          'Could not save exam:',
          err
        );

        examFormError.textContent =
          err.message;
      }
    }
  );


  // =========================================
  // ADD QUESTION TO EXISTING EXAM
  // =========================================

  questionForm.addEventListener(
    'submit',
    async (event) => {

      event.preventDefault();

      questionFormError.textContent =
        '';

      if (!editingExamId) {

        questionFormError.textContent =
          'Open an existing exam first.';

        return;
      }


      const question = {

        questionText:
          document
            .getElementById('qText')
            .value
            .trim(),

        optionA:
          document
            .getElementById('qA')
            .value
            .trim(),

        optionB:
          document
            .getElementById('qB')
            .value
            .trim(),

        optionC:
          document
            .getElementById('qC')
            .value
            .trim(),

        optionD:
          document
            .getElementById('qD')
            .value
            .trim(),

        correctOption:
          document
            .getElementById('qCorrect')
            .value

      };


      try {

        await request(
          `/exams/${editingExamId}/questions`,
          {
            method: 'POST',
            body:
              JSON.stringify({
                questions: [
                  question
                ]
              })
          }
        );


        questionForm.reset();

        alert(
          'Question added successfully.'
        );


        await loadExistingExam();

      } catch (err) {

        console.error(
          'Could not add question:',
          err
        );

        questionFormError.textContent =
          err.message;
      }
    }
  );


  // =========================================
  // RENDER QUESTIONS
  // =========================================

  function renderQuestions(
    questions
  ) {

    questionCount.textContent =
      `${questions.length} question${
        questions.length === 1
          ? ''
          : 's'
      } • Maximum ${
        questions.length * 4
      } marks`;


    if (questions.length === 0) {

      questionsList.innerHTML = `
        <div
          style="
            padding:25px;
            text-align:center;
            color:var(--muted);
            border:1px dashed var(--border);
            border-radius:12px;
          "
        >
          No questions yet.
          Add your first question above.
        </div>
      `;

      return;
    }


    questionsList.innerHTML =
      questions.map(
        (question, index) => `

        <div
          class="card"
          style="
            margin-bottom:14px;
            padding:20px;
          "
        >

          <div
            style="
              display:flex;
              justify-content:space-between;
              gap:15px;
              align-items:flex-start;
            "
          >

            <div>

              <div
                style="
                  color:#a78bfa;
                  font-size:0.8rem;
                  font-weight:700;
                  margin-bottom:7px;
                "
              >
                QUESTION ${index + 1}
              </div>

              <div
                style="
                  color:#ffffff;
                  font-weight:600;
                  line-height:1.5;
                "
              >
                ${escapeHtml(
                  question.questionText
                )}
              </div>

            </div>

            <span class="badge marks">
              +4 / -1
            </span>

          </div>


          <div
            style="
              margin-top:15px;
              display:grid;
              gap:8px;
            "
          >

            ${renderOption(
              'A',
              question.optionA,
              question.correctOption
            )}

            ${renderOption(
              'B',
              question.optionB,
              question.correctOption
            )}

            ${renderOption(
              'C',
              question.optionC,
              question.correctOption
            )}

            ${renderOption(
              'D',
              question.optionD,
              question.correctOption
            )}

          </div>


          <div
            style="
              margin-top:15px;
              color:var(--muted);
              font-size:0.78rem;
            "
          >
            Correct answer:
            <strong
              style="color:#6ee7b7;"
            >
              ${question.correctOption}
            </strong>
          </div>

        </div>

      `
      ).join('');
  }


  // =========================================
  // OPTION RENDERER
  // =========================================

  function renderOption(
    letter,
    text,
    correct
  ) {

    const isCorrect =
      letter === correct;

    return `
      <div
        style="
          padding:10px 12px;
          border-radius:9px;
          border:1px solid ${
            isCorrect
              ? 'rgba(16,185,129,0.30)'
              : 'rgba(148,163,184,0.12)'
          };
          background:${
            isCorrect
              ? 'rgba(16,185,129,0.08)'
              : 'rgba(15,23,42,0.55)'
          };
          color:${
            isCorrect
              ? '#a7f3d0'
              : '#cbd5e1'
          };
        "
      >

        <strong>
          ${letter}.
        </strong>

        ${escapeHtml(
          text
        )}

        ${
          isCorrect
            ? `
              <span
                style="
                  float:right;
                  font-size:0.72rem;
                "
              >
                ✓ Correct
              </span>
            `
            : ''
        }

      </div>
    `;
  }


  // =========================================
  // PUBLISH / UNPUBLISH
  // =========================================

  window.togglePublish =
    async (
      examId,
      nextState
    ) => {

      try {

        await request(
          `/exams/${examId}/publish`,
          {
            method: 'PATCH',
            body:
              JSON.stringify({
                isPublished:
                  !!nextState
              })
          }
        );

        await loadMyExams();

      } catch (err) {

        alert(
          err.message
        );
      }
    };


  // =========================================
  // BACK TO EXAMS
  // =========================================

  backToExamsBtn.addEventListener(
    'click',
    () => {

      window.location.href =
        'examiner.html';

    }
  );


  // =========================================
  // ANALYTICS
  // =========================================

  document
    .getElementById(
      'loadAnalyticsBtn'
    )
    .addEventListener(
      'click',
      async () => {

        const examId =
          analyticsExamSelect.value;

        if (!examId) {

          analyticsResult.innerHTML = `
            <p class="error-text">
              Select an exam first.
            </p>
          `;

          return;
        }

        try {

          const data =
            await request(
              `/results/exam/${examId}/analytics`
            );

          const summary =
            data.summary;

          analyticsResult.innerHTML = `

            <div class="result-summary">

              <div class="stat-box">
                <div class="value">
                  ${summary.attempts}
                </div>

                <div class="label">
                  Attempts
                </div>
              </div>


              <div class="stat-box">
                <div class="value">
                  ${
                    summary.avg_percentage
                      ? Number(
                          summary.avg_percentage
                        ).toFixed(1)
                      : '0'
                  }%
                </div>

                <div class="label">
                  Average
                </div>
              </div>


              <div class="stat-box">
                <div class="value">
                  ${
                    summary.max_percentage ??
                    0
                  }%
                </div>

                <div class="label">
                  Highest
                </div>
              </div>


              <div class="stat-box">
                <div class="value">
                  ${
                    summary.min_percentage ??
                    0
                  }%
                </div>

                <div class="label">
                  Lowest
                </div>
              </div>

            </div>


            <table class="data-table">

              <thead>

                <tr>
                  <th>Student</th>
                  <th>Roll No.</th>
                  <th>Score</th>
                  <th>Percentage</th>
                </tr>

              </thead>

              <tbody>

                ${
                  (data.leaderboard || [])
                    .map(
                      result => `

                        <tr>

                          <td>
                            ${escapeHtml(
                              result.name
                            )}
                          </td>

                          <td>
                            ${escapeHtml(
                              result.roll_number ||
                              '-'
                            )}
                          </td>

                          <td>
                            ${result.score}
                            /
                            ${result.total_marks}
                          </td>

                          <td>
                            ${result.percentage}%
                          </td>

                        </tr>

                      `
                    )
                    .join('')
                }

              </tbody>

            </table>
          `;

        } catch (err) {

          analyticsResult.innerHTML = `
            <p class="error-text">
              ${escapeHtml(
                err.message
              )}
            </p>
          `;
        }
      }
    );


  // =========================================
  // HTML ESCAPE
  // =========================================

  function escapeHtml(
    value
  ) {

    const div =
      document.createElement(
        'div'
      );

    div.textContent =
      value ?? '';

    return div.innerHTML;
  }


  // =========================================
  // INITIALIZE
  // =========================================

  if (editingExamId) {

    loadExistingExam();

  } else {

    loadMyExams();

  }

})();