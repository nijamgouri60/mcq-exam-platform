# MCQ Exam Platform

A robust, full-stack online MCQ exam platform with stateless JWT authentication, concurrent multi-terminal login support, real-time answer tracking, timed submissions, fault-tolerant asynchronous result processing using worker threads, and comprehensive examiner analytics.

## 🎯 Features

- **Stateless JWT Authentication** - Secure, scalable authentication without server-side session management
- **Multi-Terminal Login** - Students and examiners can log in from multiple devices simultaneously
- **Real-Time Answer Tracking** - Question status tags: `not_visited`, `not_answered`, `answered`, `marked`, `answered_marked`
- **Timed Exams** - Automatic submission when countdown reaches zero
- **Fault-Tolerant Result Processing** - Background worker threads with retry logic and job persistence
- **Examiner Analytics** - Class performance analysis, leaderboards, and aggregate statistics
- **Role-Based Access Control** - Support for students, examiners, and admin roles
- **Cross-Browser Compatible** - Plain HTML5/CSS3/JavaScript frontend
- **Horizontal Scalability** - Stateless API design supports load balancing

## 📋 Tech Stack

| Layer               | Technology |
|---------------------|-------------------------|
| **Frontend**        | HTML5, CSS3, Vanilla JavaScript |
| **Backend**         | Node.js 18+, Express.js 4.x |
| **Database**        | MongoDB, Mongoose ODM |
| **Authentication**  | JWT (jsonwebtoken), bcryptjs |
| **Async Processing** | Node.js `worker_threads` |
| **Security**        | Helmet, CORS, rate-limiting |

## 📁 Project Structure

```
mcq-exam-platform/
├── backend/                           # Node.js/Express API
│   ├── config/                        # Database connection
│   ├── controllers/                   # Business logic
│   │   ├── authController.js
│   │   ├── examController.js
│   │   ├── resultController.js
│   │   └── sessionController.js
│   ├── middleware/                    # Authentication & error handling
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/                        # Mongoose schemas
│   │   ├── User.js
│   │   ├── Exam.js
│   │   ├── Question.js
│   │   ├── ExamSession.js
│   │   ├── Answer.js
│   │   ├── Result.js
│   │   ├── AnalysisJob.js
│   │   └── UserSession.js
│   ├── routes/                        # API endpoints
│   │   ├── authRoutes.js
│   │   ├── examRoutes.js
│   │   ├── sessionRoutes.js
│   │   └── resultRoutes.js
│   ├── workers/                       # Background processing
│   │   ├── performanceWorker.js
│   │   └── workerPool.js
│   ├── database/                      # Database initialization
│   ├── server.js                      # Express app entry point
│   └── package.json
├── frontend/                          # Client-side web app
│   ├── index.html                     # Login page
│   ├── dashboard.html                 # Dashboard
│   ├── exam.html                      # Exam interface
│   ├── examiner.html                  # Examiner panel
│   ├── results.html                   # Results page
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js                     # API client
│       ├── auth.js                    # Auth logic
│       ├── dashboard.js
│       ├── exam.js                    # Exam interface logic
│       ├── examiner.js                # Examiner analytics
│       └── results.js
├── database/
│   └── mongodb-collections.md         # Schema documentation
├── docs/
│   ├── architecture.md                # System design
│   └── uml-diagrams.md
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18.0.0 or higher
- **MongoDB** (local or Atlas instance)
- A modern web browser

### 1. Clone & Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Local MongoDB
MONGO_URI=mongodb://127.0.0.1:27017/mcq_exam_platform
JWT_SECRET=your_secret_key_change_this_in_production
PORT=5000

# Optional
WORKER_POOL_SIZE=4
WORKER_MAX_RETRIES=3
JOB_TIMEOUT_MS=30000
NODE_ENV=development
```

**For MongoDB Atlas:**
```env
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/mcq_exam_platform?retryWrites=true&w=majority
```

⚠️ **Never commit `.env` to version control.**

### 3. Initialize Database

Create indexes and optionally seed sample data:

```bash
cd backend
npm run initdb
```

### 4. Start the Backend Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

The API will be available at `http://localhost:5000`

### 5. Access the Frontend

Open your browser and navigate to the `frontend` folder:

```bash
# Option 1: Use a simple HTTP server
npx http-server frontend

# Option 2: Open directly in browser
open frontend/index.html
```

Or configure a web server (Nginx, Apache) to serve the `frontend` directory.

## 📊 MongoDB Collections

The platform uses the following MongoDB collections:

- **users** - User accounts with roles (student, examiner, admin)
- **user_sessions** - Login sessions (supports multiple concurrent logins per user)
- **exams** - Exam metadata (title, duration, pass score, etc.)
- **questions** - MCQ questions with options and correct answers
- **exam_sessions** - Student exam attempts (tracks start/end time)
- **answers** - Individual student answers with status tags
- **results** - Calculated exam results (marks, percentage, pass/fail)
- **analysis_jobs** - Async result processing jobs (pending/processing/completed/failed)

See [database/mongodb-collections.md](database/mongodb-collections.md) for detailed schema information.

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Student/Examiner registration
- `POST /api/auth/login` - Login (returns JWT token)
- `POST /api/auth/logout` - Logout and invalidate session

### Exams
- `GET /api/exams` - List all exams
- `GET /api/exams/:id` - Get exam details with questions
- `POST /api/exams` - Create exam (examiner/admin only)
- `PUT /api/exams/:id` - Update exam
- `DELETE /api/exams/:id` - Delete exam

### Exam Sessions
- `POST /api/sessions` - Start exam session
- `GET /api/sessions/:id` - Get session details
- `POST /api/sessions/:id/answer` - Submit answer to question
- `POST /api/sessions/:id/submit` - Complete exam submission

### Results & Analytics
- `GET /api/results/session/:sessionId` - Get student result
- `GET /api/results/exam/:examId/analytics` - Exam analytics (leaderboard, stats)
- `GET /api/results/user/:userId` - Student's result history

### Health Check
- `GET /health` - API health status

For detailed API documentation, refer to the route files in `backend/routes/`.

## 🔐 Authentication Flow

1. **Registration**: Student/Examiner creates account → Password hashed with bcryptjs
2. **Login**: Credentials validated → JWT token issued with user ID and role
3. **Requests**: Client sends JWT in `Authorization: Bearer <token>` header
4. **Validation**: Middleware verifies token signature and role permissions
5. **Session Tracking**: Each login creates a `user_sessions` record (supports multiple concurrent logins)

## ⚙️ Fault-Tolerant Result Processing

The platform includes a robust asynchronous job processing system for scoring exams:

1. **Job Persistence** - Exam submissions create `analysis_jobs` records in MongoDB before processing
2. **Worker Threads** - CPU-intensive scoring offloaded to background workers (bounded pool)
3. **Retry Logic** - Failed jobs automatically retry with exponential backoff
4. **Job Sweep** - Periodic cleanup detects and re-queues stuck jobs (5+ minute timeout)
5. **Crash Recovery** - Jobs persist across server restarts

**Configuration:**
```env
WORKER_POOL_SIZE=4              # Concurrent worker threads
WORKER_MAX_RETRIES=3            # Max retry attempts
JOB_TIMEOUT_MS=30000            # 30 second job timeout
```

## 🎓 Usage Guide

### For Students
1. Visit `index.html` and register or login
2. View available exams on the dashboard
3. Click "Start Exam" to begin an exam session
4. Navigate questions using the status-coded palette
5. Mark for review or answer questions
6. Submit exam (auto-submission on time expiry)
7. View results and performance on results page

### For Examiners
1. Login with examiner credentials
2. Create new exams with questions via exam interface
3. View student performance analytics on examiner dashboard
4. Monitor exam statistics, leaderboards, and class performance

## 📈 Architecture Highlights

- **Stateless REST API** - JWT-based auth enables horizontal scaling
- **Microservice-Ready** - Clear separation of concerns (controllers, models, routes)
- **Worker Thread Pool** - Prevents event loop blocking during heavy computation
- **Error Handling** - Comprehensive error handling middleware with proper HTTP status codes
- **Security** - Helmet for HTTP headers, bcryptjs for password hashing, rate limiting

See [docs/architecture.md](docs/architecture.md) for detailed system design.

## 🛠️ Development

### Running Tests
```bash
npm test
```

### Code Style
Follow Node.js/Express best practices. Use meaningful variable names and add comments for complex logic.

### Adding a New Feature
1. Create model in `backend/models/`
2. Add controller logic in `backend/controllers/`
3. Define routes in `backend/routes/`
4. Update frontend UI in `frontend/`
5. Test with API client (Postman, cURL, etc.)

## 🚨 Troubleshooting

| Issue | Solution |
|-------|----------|
| MongoDB connection fails | Verify `MONGO_URI` in `.env` and MongoDB is running |
| JWT token expired | Re-login to get a new token |
| CORS errors | Ensure frontend and backend URLs match CORS config |
| Worker threads not processing | Check `WORKER_POOL_SIZE` and `JOB_TIMEOUT_MS` settings |
| Exam not submitting | Check browser console for errors, verify JWT token validity |

## 📝 License

MIT License - See LICENSE file for details

## 🤝 Contributing

Contributions are welcome! Please follow existing code patterns and test thoroughly before submitting.

## 📧 Support

For issues or questions, please open an issue in the repository.

To create sample accounts, exam and questions:
```bash
npm run initdb -- --seed
```

Seed accounts:
- Examiner: `admin@example.com` / `Password123`
- Student: `student@example.com` / `Password123`

These credentials are for local testing only. Change/remove them before deployment.

### 5. Start backend
```bash
npm start
```

Health check: `http://localhost:5000/health`

### 6. Start frontend
From another terminal:
```bash
cd frontend
npx http-server -p 8080
```
Open `http://localhost:8080`.

## Sensitive values you must provide
You need to change these yourself in `backend/.env`:

1. `MONGO_URI` — your local MongoDB or MongoDB Atlas URI.
2. `JWT_SECRET` — a strong random secret.
3. If using MongoDB Atlas, the database username/password are part of the URI.

Do **not** paste these secrets into GitHub or the frontend.

## Important migration note
The old MySQL connection pool, SQL schema and SQL seed files were replaced by Mongoose models and a MongoDB initializer. The frontend API contract was kept compatible, so no frontend database code is required.
