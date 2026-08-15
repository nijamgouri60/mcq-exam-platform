# UML Diagrams

These are written in [Mermaid](https://mermaid.js.org/) syntax. Paste any
block into the Mermaid Live Editor, a Markdown viewer that supports Mermaid
(GitHub, GitLab, VS Code), or Claude's own diagram tool to render it.

## 1. Use Case Diagram

```mermaid
graph LR
  Student((Student))
  Examiner((Examiner / Admin))

  subgraph "MCQ Exam Platform"
    UC1[Register / Login]
    UC2[Browse available exams]
    UC3[Attempt exam - answer, mark for review, navigate]
    UC4[Submit exam]
    UC5[View own results]
    UC6[Create exam]
    UC7[Add questions to exam]
    UC8[Publish / unpublish exam]
    UC9[View class analytics & leaderboard]
  end

  Student --> UC1
  Student --> UC2
  Student --> UC3
  Student --> UC4
  Student --> UC5

  Examiner --> UC1
  Examiner --> UC6
  Examiner --> UC7
  Examiner --> UC8
  Examiner --> UC9
```

## 2. Class Diagram (domain model)

```mermaid
classDiagram
  class User {
    +int id
    +string name
    +string email
    +string passwordHash
    +Role role
    +string rollNumber
    +boolean isActive
  }

  class UserSession {
    +int id
    +int userId
    +string jti
    +string ipAddress
    +string deviceLabel
    +datetime loginAt
    +boolean isRevoked
  }

  class Exam {
    +int id
    +string title
    +string description
    +int durationMinutes
    +int totalMarks
    +decimal negativeMarking
    +boolean isPublished
    +int createdBy
  }

  class Question {
    +int id
    +int examId
    +string questionText
    +string optionA
    +string optionB
    +string optionC
    +string optionD
    +char correctOption
    +int marks
  }

  class ExamSession {
    +int id
    +int userId
    +int examId
    +string ipAddress
    +SessionStatus status
    +datetime startTime
    +datetime endTime
  }

  class Answer {
    +int id
    +int sessionId
    +int questionId
    +char selectedOption
    +boolean isMarkedForReview
    +AnswerStatus status
  }

  class Result {
    +int id
    +int sessionId
    +int correctCount
    +int wrongCount
    +int unansweredCount
    +decimal score
    +decimal percentage
    +string processedByWorker
  }

  class AnalysisJob {
    +int id
    +int sessionId
    +JobStatus status
    +int retryCount
    +string lastError
  }

  class WorkerPool {
    +enqueueJob(sessionId)
    -runJob(sessionId)
    -recordFailureAndMaybeRetry(sessionId, error)
    -sweepStuckJobs()
  }

  User "1" --> "many" UserSession
  User "1" --> "many" ExamSession : attempts
  Exam "1" --> "many" Question
  Exam "1" --> "many" ExamSession
  ExamSession "1" --> "many" Answer
  Question "1" --> "many" Answer
  ExamSession "1" --> "1" Result
  ExamSession "1" --> "1" AnalysisJob
  WorkerPool ..> AnalysisJob : processes
  WorkerPool ..> Result : produces
```

## 3. Sequence Diagram - Attempt & Submit Flow

```mermaid
sequenceDiagram
  actor S as Student (Browser, any terminal)
  participant API as Express REST API
  participant DB as MySQL
  participant WP as Worker Pool
  participant W as worker_thread

  S->>API: POST /auth/login
  API->>DB: verify credentials, insert user_sessions row
  API-->>S: JWT token

  S->>API: POST /sessions/exams/:id/start
  API->>DB: create/resume exam_sessions row + answer placeholders
  API-->>S: sessionId, startTime

  loop per question
    S->>API: POST /sessions/:id/answers (selected option, mark-for-review)
    API->>DB: upsert answers row, compute tag status
    API-->>S: updated status
  end

  S->>API: POST /sessions/:id/submit
  API->>DB: mark session submitted, insert analysis_jobs (pending)
  API->>WP: enqueueJob(sessionId)
  API-->>S: 200 "processing"

  WP->>W: spawn worker_thread(workerData:{sessionId})
  W->>DB: read answers + correct options, compute score (transaction)
  alt success
    W->>DB: upsert results, mark session evaluated, job completed
    W-->>WP: {ok:true}
  else worker crash / timeout / error
    W-->>WP: 'error' or 'exit' event
    WP->>DB: mark job failed/pending, increment retry_count
    WP->>WP: re-enqueue with exponential backoff (up to MAX_RETRIES)
  end

  loop polling
    S->>API: GET /results/session/:id
    API->>DB: read results row
    API-->>S: 202 "processing" OR 200 result payload
  end
```

## 4. Activity Diagram - Fault-Tolerant Worker Pool

```mermaid
flowchart TD
  A[Job enqueued: sessionId] --> B{In-flight workers < POOL_SIZE?}
  B -- No --> C[Wait in queue]
  C --> B
  B -- Yes --> D[Mark analysis_jobs = processing]
  D --> E[Spawn dedicated worker_thread]
  E --> F{Worker result}
  F -- message ok --> G[Persist result, mark session evaluated]
  F -- message error / thrown --> H[recordFailureAndMaybeRetry]
  F -- crash / non-zero exit / timeout --> H
  G --> I[Slot freed, pump queue]
  H --> J{retryCount > MAX_RETRIES?}
  J -- Yes --> K[Mark job failed permanently, alert/log]
  J -- No --> L[Backoff, then re-enqueue job]
  K --> I
  L --> I
  I --> B
```
