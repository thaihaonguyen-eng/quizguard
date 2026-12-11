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

function getUserRoom(userId) {
  return `user:${String(userId)}`;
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
 * Send a direct warning popup/toast to a specific student's attempt room and user room.
 */
function emitStudentWarning(attemptId, payload, studentId = null) {
  if (!ioInstance) return;
  let target = ioInstance.to(getAttemptRoom(attemptId));
  if (studentId) {
    target = target.to(getUserRoom(studentId));
  }
  target.emit('student:warning', payload);
}

/**
 * Notify both the student's attempt/user room and teacher's monitor room of an exam time extension.
 */
function emitTimeExtended(examId, attemptId, payload, studentId = null) {
  if (!ioInstance) return;
  let studentTarget = ioInstance.to(getAttemptRoom(attemptId));
  if (studentId) {
    studentTarget = studentTarget.to(getUserRoom(studentId));
  }
  studentTarget.emit('student:time_extended', payload);
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:time_extended', payload);
}

/**
 * Notify a student's attempt/user room that their exam was force-submitted or auto-submitted.
 */
function emitForceSubmitted(attemptId, payload, studentId = null) {
  if (!ioInstance) return;
  let target = ioInstance.to(getAttemptRoom(attemptId));
  if (studentId) {
    target = target.to(getUserRoom(studentId));
  }
  target.emit('student:force_submitted', payload);
}

/**
 * Notify student that a previously submitted/locked attempt has been reopened.
 */
function emitAttemptReopened(_examId, attemptId, payload, studentId = null) {
  if (!ioInstance) return;
  let target = ioInstance.to(getAttemptRoom(attemptId));
  if (studentId) {
    target = target.to(getUserRoom(studentId));
  }
  target.emit('student:attempt_reopened', payload);
}

/**
 * Notify monitor room and student when an attempt is deleted so the student can retake.
 */
function emitAttemptRemoved(examId, attemptId, payload, studentId = null) {
  if (!ioInstance) return;
  ioInstance.to(getMonitorRoom(examId)).emit('monitor:attempt_removed', {
    attemptId: String(attemptId),
  });
  let target = ioInstance.to(getAttemptRoom(attemptId));
  if (studentId) {
    target = target.to(getUserRoom(studentId));
  }
  target.emit('student:retake_allowed', payload);
}

module.exports = {
  setIO,
  getIO,
  getMonitorRoom,
  getStudentsRoom,
  getAttemptRoom,
  getUserRoom,
  emitStudentStatus,
  emitProgressUpdate,
  emitViolationAlert,
  emitAttemptSubmitted,
  emitExamStatusChanged,
  emitStudentWarning,
  emitTimeExtended,
  emitForceSubmitted,
  emitAttemptReopened,
  emitAttemptRemoved,
};
