# MongoDB collections

The project uses MongoDB collections instead of SQL tables.

| Collection | Purpose |
|---|---|
| `users` | Student/examiner/admin accounts and password hashes |
| `user_sessions` | JWT session IDs (JTI), device/IP metadata, revocation |
| `exams` | Exam metadata, duration, marks and publication state |
| `questions` | Questions, four options, correct option and marks |
| `exam_sessions` | One student's attempt for one exam |
| `answers` | Per-question answer and review status |
| `results` | Final score and performance summary |
| `analysis_jobs` | Background result-processing queue and retry state |

Indexes and uniqueness rules are created by `npm run initdb`.
