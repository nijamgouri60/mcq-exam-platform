require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const examRoutes = require('./routes/examRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const resultRoutes = require('./routes/resultRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/results', resultRoutes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`MCQ Exam Platform API listening on port ${PORT}`);
      console.log(`MongoDB database: ${require('mongoose').connection.name}`);
      console.log(`Fault-tolerant worker pool size: ${process.env.WORKER_POOL_SIZE || 4}`);
    });
  } catch (err) {
    console.error('[startup] MongoDB connection failed:', err.message);
    process.exit(1);
  }
}
start();
