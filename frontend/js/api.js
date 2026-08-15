/**
 * api.js - thin fetch wrapper for the MCQ Exam Platform REST API.
 *
 * Works from any browser on any physical machine/terminal that can
 * reach the backend base URL below (client-server architecture).
 */

const API = (() => {

  const BASE_URL =
    window.MCQ_API_BASE_URL ||
    'http://localhost:5000/api';


  // =====================================================
  // TOKEN
  // =====================================================

  function getToken() {
    return localStorage.getItem('mcq_token');
  }


  function setToken(token) {

    if (token) {
      localStorage.setItem(
        'mcq_token',
        token
      );
    } else {
      localStorage.removeItem(
        'mcq_token'
      );
    }

  }


  // =====================================================
  // USER
  // =====================================================

  function setUser(user) {

    if (user) {

      localStorage.setItem(
        'mcq_user',
        JSON.stringify(user)
      );

    } else {

      localStorage.removeItem(
        'mcq_user'
      );

    }

  }


  function getUser() {

    const raw =
      localStorage.getItem(
        'mcq_user'
      );

    return raw
      ? JSON.parse(raw)
      : null;

  }


  // =====================================================
  // GENERIC REQUEST
  // =====================================================

  async function request(
    path,
    {
      method = 'GET',
      body,
      auth = true
    } = {}
  ) {

    const headers = {
      'Content-Type':
        'application/json'
    };


    if (auth) {

      const token =
        getToken();

      if (token) {

        headers.Authorization =
          `Bearer ${token}`;

      }

    }


    const response =
      await fetch(
        `${BASE_URL}${path}`,
        {
          method,
          headers,
          body:
            body
              ? JSON.stringify(body)
              : undefined
        }
      );


    let data = null;


    try {

      data =
        await response.json();

    } catch (e) {

      data = null;

    }


    /*
     * 202 is intentionally treated as
     * a usable response because results
     * are processed asynchronously.
     */

    if (
      !response.ok &&
      response.status !== 202
    ) {

      const message =
        (
          data &&
          data.message
        ) ||
        `Request failed (${response.status})`;


      const error =
        new Error(message);


      error.status =
        response.status;


      throw error;

    }


    return {
      status:
        response.status,

      data
    };

  }


  // =====================================================
  // API METHODS
  // =====================================================

  return {

    // ---------------------------------------------------
    // Authentication
    // ---------------------------------------------------

    getToken,
    setToken,
    setUser,
    getUser,

    register:
      (payload) =>
        request(
          '/auth/register',
          {
            method: 'POST',
            body: payload,
            auth: false
          }
        ),

    login:
      (payload) =>
        request(
          '/auth/login',
          {
            method: 'POST',
            body: payload,
            auth: false
          }
        ),

    logout:
      () =>
        request(
          '/auth/logout',
          {
            method: 'POST'
          }
        ),

    mySessions:
      () =>
        request(
          '/auth/sessions'
        ),


    // ---------------------------------------------------
    // Exams
    // ---------------------------------------------------

    listExams:
      () =>
        request(
          '/exams'
        ),

    getExamForAttempt:
      (examId) =>
        request(
          `/exams/${examId}/attempt`
        ),


    // ---------------------------------------------------
    // Exam Sessions
    // ---------------------------------------------------

    startSession:
      (examId) =>
        request(
          `/sessions/exams/${examId}/start`,
          {
            method: 'POST'
          }
        ),

    saveAnswer:
      (sessionId, payload) =>
        request(
          `/sessions/${sessionId}/answers`,
          {
            method: 'POST',
            body: payload
          }
        ),

    getSessionStatus:
      (sessionId) =>
        request(
          `/sessions/${sessionId}/status`
        ),

    submitSession:
      (sessionId, payload) =>
        request(
          `/sessions/${sessionId}/submit`,
          {
            method: 'POST',
            body: payload
          }
        ),


    // ---------------------------------------------------
    // Results
    // ---------------------------------------------------

    getResult:
      (sessionId) =>
        request(
          `/results/session/${sessionId}`
        ),


    getMyResults:
      () =>
        request(
          '/results/mine'
        ),


    /*
     * NEW:
     * Get detailed question-by-question
     * answer analysis for a completed exam.
     */

    getAnswerAnalysis:
      (sessionId) =>
        request(
          `/results/session/${sessionId}/analysis`
        ),


    // ---------------------------------------------------
    // Examiner
    // ---------------------------------------------------

    listMyExams:
      () =>
        request(
          '/exams/mine'
        ),

    createExam:
      (payload) =>
        request(
          '/exams',
          {
            method: 'POST',
            body: payload
          }
        ),

    addQuestions:
      (examId, questions) =>
        request(
          `/exams/${examId}/questions`,
          {
            method: 'POST',
            body: {
              questions
            }
          }
        ),

    setPublishStatus:
      (examId, isPublished) =>
        request(
          `/exams/${examId}/publish`,
          {
            method: 'PATCH',
            body: {
              isPublished
            }
          }
        ),

    getExamAnalytics:
      (examId) =>
        request(
          `/results/exam/${examId}/analytics`
        )

  };

})();