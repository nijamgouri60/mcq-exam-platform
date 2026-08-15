const path = require('path');
const { Worker } = require('worker_threads');
const AnalysisJob = require('../models/AnalysisJob');

const POOL_SIZE = Number(process.env.WORKER_POOL_SIZE) || 4;
const MAX_RETRIES = Number(process.env.WORKER_MAX_RETRIES) || 3;
const JOB_TIMEOUT_MS = 30_000;
const STUCK_JOB_SWEEP_MS = 60_000;
const WORKER_SCRIPT = path.join(__dirname, 'performanceWorker.js');
const queue = [];
let inFlight = 0;

function log(...args) { console.log('[workerPool]', ...args); }
function enqueueJob(sessionId) { if (!queue.includes(sessionId)) queue.push(sessionId); pumpQueue(); }
function pumpQueue() { while (inFlight < POOL_SIZE && queue.length) runJob(queue.shift()); }

function runJob(sessionId) {
  inFlight += 1;
  AnalysisJob.updateOne({ sessionId }, { $set: { status: 'processing' } }).catch(err => log('could not mark job processing:', err.message));
  const worker = new Worker(WORKER_SCRIPT, { workerData: { sessionId } });
  let settled = false;
  const timeout = setTimeout(() => { if (!settled) { log(`session ${sessionId} timed out; terminating worker.`); worker.terminate(); } }, JOB_TIMEOUT_MS);
  const finish = () => { if (settled) return; settled = true; clearTimeout(timeout); inFlight = Math.max(0, inFlight - 1); pumpQueue(); };
  worker.on('message', async msg => {
    if (msg.ok) log(`session ${msg.sessionId} scored successfully.`);
    else { log(`session ${msg.sessionId} failed: ${msg.error}`); await recordFailureAndMaybeRetry(msg.sessionId, msg.error); }
    finish();
  });
  worker.on('error', async err => { await recordFailureAndMaybeRetry(sessionId, err.message); finish(); });
  worker.on('exit', async code => { if (!settled && code !== 0) await recordFailureAndMaybeRetry(sessionId, `worker exited with code ${code}`); finish(); });
}

async function recordFailureAndMaybeRetry(sessionId, errorMessage) {
  try {
    const job = await AnalysisJob.findOne({ sessionId }).lean();
    const retryCount = (job?.retryCount || 0) + 1;
    if (retryCount > MAX_RETRIES) {
      await AnalysisJob.updateOne({ sessionId }, { $set: { status: 'failed', retryCount, lastError: errorMessage } });
      log(`session ${sessionId} permanently failed after ${retryCount} attempts.`);
      return;
    }
    await AnalysisJob.updateOne({ sessionId }, { $set: { status: 'pending', retryCount, lastError: errorMessage } });
    const backoffMs = Math.min(30_000, 1000 * 2 ** retryCount);
    setTimeout(() => enqueueJob(sessionId), backoffMs);
  } catch (err) { log('failed to record job failure:', err.message); }
}

async function sweepStuckJobs() {
  try {
    const cutoff = new Date(Date.now() - 5 * 60 * 1000);
    const jobs = await AnalysisJob.find({ status: { $in: ['pending', 'processing'] }, updatedAt: { $lt: cutoff } }).select('sessionId').lean();
    jobs.forEach(job => enqueueJob(job.sessionId.toString()));
  } catch (err) { log('sweep failed:', err.message); }
}

setInterval(sweepStuckJobs, STUCK_JOB_SWEEP_MS).unref();
module.exports = { enqueueJob };
