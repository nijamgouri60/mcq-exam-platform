# Architecture Notes

## Architectural style: Client-Server

The platform follows a classic **two-tier client-server architecture** with a
clear separation of concerns:

- **Client tier** - a static HTML5/CSS3/JavaScript single-purpose web app.
  It holds no business logic beyond UI state (which question is on screen,
  the countdown timer); every read or write of exam data goes through the
  REST API. Because it's a plain browser client with no server-side session
  affinity, it can run unmodified on any physical machine or terminal that
  can reach the API's base URL - satisfying the "login from different
  terminals from different physical machines" requirement.
- **Server tier** - a Node.js/Express REST API backed by MySQL. Authentication
  is stateless (JWT), so the server does not need sticky sessions or shared
  in-memory session state, which also means the API could be horizontally
  scaled behind a load balancer without extra work.

## Requirement -> Design mapping

| Requirement | How it's met |
|---|---|
| Login from different terminals/machines | Stateless JWT auth; CORS open to any origin; each login recorded as its own `user_sessions` row rather than a single "current session" per user, so concurrent logins from multiple machines don't conflict. |
| User registration & authentication | `POST /api/auth/register`, `POST /api/auth/login`; bcrypt password hashing; role-based access control (`student`, `examiner`, `admin`) enforced by `middleware/auth.js`. |
| User-friendly interface with time to submit | `exam.html` / `js/exam.js` implement a live countdown timer computed from the session's recorded `start_time` + the exam's `duration_minutes`, with automatic submission when it hits zero. |
| Answered-question tags | Every question has a `status` in the `answers` table: `not_visited`, `not_answered`, `answered`, `marked`, `answered_marked`. The question palette in `exam.html` color-codes these exactly like a typical proctored-exam UI. |
| Fault-tolerant multithreaded server processing module for performance analysis | `backend/workers/workerPool.js` + `performanceWorker.js` (see below). |
| Client-server architecture | Described above. |

## The fault-tolerant multithreaded performance-analysis module

This is the most important non-functional requirement, so it's worth
detailing how each property is achieved.

**Multithreaded.** Node.js is single-threaded by default; CPU-bound or
batch-style work (scoring an exam: joining every answer against every
question's correct option, computing marks with negative marking, writing
aggregate stats) is offloaded to the built-in `worker_threads` module so it
never blocks the event loop that's serving other students' HTTP requests.
Each scoring job gets its **own** worker thread (bounded by
`WORKER_POOL_SIZE` concurrent threads), which gives full crash isolation:
one thread misbehaving cannot corrupt or stall another student's result.

**Fault-tolerant.** Three layers of protection:

1. **Durable job record before dispatch.** `POST /sessions/:id/submit`
   writes a row to `analysis_jobs` (`status = 'pending'`) *before* calling
   `workerPool.enqueueJob()`. If the whole server process were killed at
   that exact instant, the job still exists on disk in MySQL and will be
   picked up later - nothing is only "in RAM".
2. **Per-job retry with backoff.** If a worker's `error` event fires, it
   exits with a non-zero code, or it fails to finish within
   `JOB_TIMEOUT_MS`, `workerPool.js` catches that, increments
   `analysis_jobs.retry_count`, and re-enqueues the job after an
   exponential backoff delay - up to `WORKER_MAX_RETRIES` attempts before
   giving up and marking the job `failed` for manual/administrative
   follow-up.
3. **Stuck-job sweep.** A `setInterval` sweep (`sweepStuckJobs`) runs every
   60 seconds and re-queues any job that has been sitting in `pending` or
   `processing` for more than 5 minutes. This is the safety net that
   recovers work if the *entire Node process* crashed mid-job (e.g. OOM,
   `pm2`/systemd restart) with no in-memory retry logic left to catch it.

**Performance analysis.** Beyond per-student scoring, `resultController.js`
exposes `GET /api/results/exam/:examId/analytics`, which aggregates the
`results` table for class average/high/low and a ranked leaderboard - this
is the "student performance analysis" surface examiners see.

## Suggested extensions (not implemented, noted for future work)

- Move `analysis_jobs` polling to a message broker (e.g. Redis/BullMQ) if the
  platform needs to scale across multiple server processes/machines, since
  the current in-process worker pool only coordinates jobs within a single
  Node.js instance.
- WebSocket push instead of client-side polling on `results.html` for
  instant result delivery.
- Add MFA/device-approval if multi-terminal login should be more tightly
  controlled, and a UI to review/revoke `user_sessions` from other machines.
