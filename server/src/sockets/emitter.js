let ioInstance = null;

/**
 * Register the Socket.io server instance (attached in Step 3).
 */
function setIO(io) {
  ioInstance = io;
}

/**
 * Retrieve the registered Socket.io instance, or null if not yet initialized.
 */
function getIO() {
  return ioInstance;
}

function getMonitorRoom(examId) {
  return `exam:${String(examId)}:monitor`;
}

function getStudentsRoom(examId) {
  return `exam:${String(examId)}:students`;
}

function getAttemptRoom(attemptId) {
  return `attempt:${String(attemptId)}`;
}

/**
 * Emit student online/offline/join status to the teacher's monitor room. Safe no-op if Socket.io is unattached.
 */
function emitStudentStatus(examId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:student_status', payload);
}

/**
 * Emit student answer progress to the teacher's monitor room. Safe no-op if Socket.io is unattached.
 */
function emitProgressUpdate(examId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:progress_update', payload);
}

/**
 * Emit student tab-switch / blur violation alert to the teacher's monitor room.
 */
function emitViolationAlert(examId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:violation_alert', payload);
}

/**
 * Emit student submission/expiration event to the teacher's monitor room. Safe no-op if Socket.io is unattached.
 */
function emitAttemptSubmitted(examId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:attempt_submitted', payload);
}

/**
 * Emit exam room open/close status changes. Safe no-op if Socket.io is unattached.
 */
function emitExamStatusChanged(examId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:exam_status_changed', payload);
}

/**
 * Send a direct warning popup/toast to a specific student's attempt room.
 */
function emitStudentWarning(attemptId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getAttemptRoom(attemptId)).emit('student:warning', payload);
}

/**
 * Notify both the student's attempt room and teacher's monitor room of an exam time extension.
 */
function emitTimeExtended(examId, attemptId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getAttemptRoom(attemptId)).emit('student:time_extended', payload);
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:time_extended', payload);
}

/**
 * Notify a student's attempt room that their exam was force-submitted or auto-submitted.
 */
function emitForceSubmitted(attemptId, payload) {
  if (!ioInstance) return;
  ioInstance.to(getAttemptRoom(attemptId)).emit('student:force_submitted', payload);
}

module.exports = {
  setIO,
  getIO,
  getMonitorRoom,
  getStudentsRoom,
  getAttemptRoom,
  emitStudentStatus,
  emitProgressUpdate,
  emitViolationAlert,
  emitAttemptSubmitted,
  emitExamStatusChanged,
  emitStudentWarning,
  emitTimeExtended,
  emitForceSubmitted,
};
