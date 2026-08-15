(() => {
  // =========================================
  // AUTH CHECK
  // =========================================

  if (!API.getToken()) {
    window.location.href = 'index.html';
    return;
  }

  const user = API.getUser();

  // =========================================
  // DOM ELEMENTS
  // =========================================

  const userLabel =
    document.getElementById('userLabel');

  const examinerLink =
    document.getElementById('examinerLink');

  const logoutBtn =
    document.getElementById('logoutBtn');

  const examList =
    document.getElementById('examList');

  const resultsList =
    document.getElementById('resultsList');

  // =========================================
  // USER ROLE
  // =========================================

  userLabel.textContent =
    `${user.name} (${user.role})`;

  const isStudent =
    user.role === 'student';

  const isExaminer =
    user.role === 'examiner';

  const isAdmin =
    user.role === 'admin';

  // =========================================
  // EXAMINER LINK
  // =========================================

  if (
    (isExaminer || isAdmin) &&
    examinerLink
  ) {
    examinerLink.style.display =
      'inline-block';
  }

  // =========================================
  // LOGOUT
  // =========================================

  logoutBtn.addEventListener(
    'click',
    async () => {

      try {
        await API.logout();
      } catch (e) {
        console.log(
          'Logout request failed:',
          e.message
        );
      }

      API.setToken(null);
      API.setUser(null);

      window.location.href =
        'index.html';
    }
  );

  // =========================================
  // LOAD EXAMS
  // =========================================

  async function loadExams() {

    try {

      const { data } =
        await API.listExams();

      const exams =
        data.exams || [];

      // No exams
      if (exams.length === 0) {

        examList.innerHTML = `
          <p class="hint-text">
            No exams are published yet.
          </p>
        `;

        return;
      }

      // Create exam cards
      examList.innerHTML =
        exams.map((exam) => {

          const examId =
            exam._id;

          // ===================================
          // STUDENT BUTTON
          // ===================================

          let actionButton = '';

          if (isStudent) {

            actionButton = `
              <button
                class="btn"
                onclick="startExam('${examId}')"
              >
                Start Exam
              </button>
            `;

          }

          // ===================================
          // EXAMINER BUTTON
          // ===================================

          else if (
            isExaminer ||
            isAdmin
          ) {

            actionButton = `
              <button
                class="btn secondary"
                onclick="manageExam('${examId}')"
              >
                Manage Exam
              </button>
            `;

          }

          // ===================================
          // EXAM CARD
          // ===================================

          return `
            <div class="exam-list-item">

              <div>

                <div style="
                  font-weight:700;
                  font-size:1rem;
                  color:#ffffff;
                ">
                  ${escapeHtml(
                    exam.title
                  )}
                </div>

                <div style="
                  color:var(--muted);
                  font-size:0.85rem;
                  margin-top:6px;
                  line-height:1.5;
                ">
                  ${escapeHtml(
                    exam.description ||
                    'No description available.'
                  )}
                </div>

                <div style="
                  margin-top:10px;
                  display:flex;
                  gap:8px;
                  flex-wrap:wrap;
                ">

                  <span class="badge duration">
                    ${exam.durationMinutes ?? 0}
                    min
                  </span>

                  <span class="badge marks">
                    ${exam.totalMarks ?? 0}
                    marks
                  </span>

                </div>

              </div>

              <div>
                ${actionButton}
              </div>

            </div>
          `;

        }).join('');

    } catch (err) {

      console.error(
        'Could not load exams:',
        err
      );

      examList.innerHTML = `
        <p class="error-text">
          ${escapeHtml(
            err.message
          )}
        </p>
      `;
    }
  }

  // =========================================
  // STUDENT RESULTS
  // =========================================

  async function loadResults() {

    /*
     * Examiner/Admin should NOT access
     * the student results endpoint.
     */

    if (!isStudent) {

      if (resultsList) {

        const resultsCard =
          resultsList.closest('.card');

        if (resultsCard) {

          resultsCard.style.display =
            'none';

        }
      }

      return;
    }

    if (!resultsList) {
      return;
    }

    try {

      const { data } =
        await API.getMyResults();

      const results =
        data.results || [];

      // No previous results
      if (results.length === 0) {

        resultsList.innerHTML = `
          <p class="hint-text">
            You have not completed any exams yet.
          </p>
        `;

        return;
      }

      // Results table
      resultsList.innerHTML = `
        <table class="data-table">

          <thead>

            <tr>
              <th>Exam</th>
              <th>Score</th>
              <th>Percentage</th>
              <th>Date</th>
            </tr>

          </thead>

          <tbody>

            ${results.map((r) => `

              <tr>

                <td>
                  ${escapeHtml(
                    r.examTitle ||
                    r.exam_title ||
                    'Unknown Exam'
                  )}
                </td>

                <td>
                  ${r.score ?? 0}
                  /
                  ${
                    r.totalMarks ??
                    r.total_marks ??
                    0
                  }
                </td>

                <td>
                  ${r.percentage ?? 0}%
                </td>

                <td>
                  ${
                    r.processedAt ||
                    r.processed_at
                      ? new Date(
                          r.processedAt ||
                          r.processed_at
                        ).toLocaleString()
                      : '-'
                  }
                </td>

              </tr>

            `).join('')}

          </tbody>

        </table>
      `;

    } catch (err) {

      console.error(
        'Could not load results:',
        err
      );

      resultsList.innerHTML = `
        <p class="error-text">
          ${escapeHtml(
            err.message
          )}
        </p>
      `;
    }
  }

  // =========================================
  // STUDENT - START EXAM
  // =========================================

  window.startExam =
    async (examId) => {

      /*
       * Only students can start exams.
       */

      if (!isStudent) {

        alert(
          'Only students can start an exam.'
        );

        return;
      }

      console.log(
        'Starting exam with ID:',
        examId
      );

      if (
        !examId ||
        examId === 'undefined'
      ) {

        alert(
          'Invalid exam ID.'
        );

        return;
      }

      try {

        // Verify exam
        await API.getExamForAttempt(
          examId
        );

        // Create/resume session
        await API.startSession(
          examId
        );

        // Open exam
        window.location.href =
          `exam.html?examId=${
            encodeURIComponent(
              examId
            )
          }`;

      } catch (err) {

        console.error(
          'Could not start exam:',
          err
        );

        alert(
          err.message ||
          'Could not start exam.'
        );
      }
    };

  // =========================================
  // EXAMINER - MANAGE EXAM
  // =========================================

  window.manageExam =
    (examId) => {

      /*
       * Only examiner/admin can manage exams.
       */

      if (
        !isExaminer &&
        !isAdmin
      ) {

        alert(
          'You do not have permission to manage exams.'
        );

        return;
      }

      if (
        !examId ||
        examId === 'undefined'
      ) {

        alert(
          'Invalid exam ID.'
        );

        return;
      }

      console.log(
        'Managing exam:',
        examId
      );

      /*
       * Open examiner exam management page.
       *
       * IMPORTANT:
       * examiner.html must exist.
       */

      window.location.href =
        `examiner.html?examId=${
          encodeURIComponent(
            examId
          )
        }`;
    };

  // =========================================
  // HTML ESCAPE
  // =========================================

  function escapeHtml(str) {

    const div =
      document.createElement(
        'div'
      );

    div.textContent =
      str ?? '';

    return div.innerHTML;
  }

  // =========================================
  // INITIALIZE
  // =========================================

  loadExams();

  loadResults();

})();