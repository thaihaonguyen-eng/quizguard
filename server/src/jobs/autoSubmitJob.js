const ExamAttempt = require('../models/ExamAttempt');
const attemptService = require('../services/attempt.service');
const emitter = require('../sockets/emitter');

let intervalHandle = null;
let isRunning = false;

/**
 * Scan for all in-progress attempts whose expiresAt has passed and auto-submit/grade them.
 */
async function runAutoSubmitSweep() {
  if (isRunning) return { skipped: true, processed: 0 };
  isRunning = true;

  let processed = 0;
  try {
    const now = new Date();
    const expiredAttempts = await ExamAttempt.find({
      status: 'in_progress',
      expiresAt: { $lte: now },
    })
      .select('_id exam')
      .lean();

    for (const item of expiredAttempts) {
      try {
        await attemptService.gradeAndFinalizeAttempt(item._id, {
          autoSubmitted: true,
          autoSubmitReason: 'timeout',
        });
        emitter.emitForceSubmitted(item._id, {
          attemptId: String(item._id),
          reason: 'timeout',
          message: 'Đã hết thời gian làm bài. Hệ thống đã tự động thu bài của bạn.',
        });
        processed += 1;
      } catch (err) {
        console.error(
          `[AutoSubmitJob] Failed to auto-submit attempt ${item._id}: ${err.message}`
        );
      }
    }

    if (processed > 0) {
      console.log(`[AutoSubmitJob] Auto-submitted ${processed} expired attempt(s).`);
    }

    return { skipped: false, processed };
  } catch (err) {
    console.error(`[AutoSubmitJob] Sweep error: ${err.message}`);
    return { skipped: false, processed, error: err.message };
  } finally {
    isRunning = false;
  }
}

/**
 * Start the periodic background sweep (default: every 60 seconds).
 */
function startAutoSubmitJob(intervalMs = 60_000) {
  if (intervalHandle) return intervalHandle;

  // Run an initial sweep shortly after startup, then periodically
  intervalHandle = setInterval(() => {
    runAutoSubmitSweep();
  }, intervalMs);

  if (typeof intervalHandle.unref === 'function') {
    intervalHandle.unref();
  }

  console.log(`[AutoSubmitJob] Started (interval: ${intervalMs}ms)`);
  return intervalHandle;
}

function stopAutoSubmitJob() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}

module.exports = {
  runAutoSubmitSweep,
  startAutoSubmitJob,
  stopAutoSubmitJob,
};
