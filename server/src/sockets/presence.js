const examPresence = new Map(); // examId -> Map<attemptId, Set<socketId>>
const socketIndex = new Map(); // socketId -> { examId, attemptId }

/**
 * Mark an exam attempt as online for a given socketId.
 */
function markOnline(examId, attemptId, socketId) {
  const eId = String(examId);
  const aId = String(attemptId);
  const sId = String(socketId);

  if (!examPresence.has(eId)) {
    examPresence.set(eId, new Map());
  }
  const attemptsMap = examPresence.get(eId);
  if (!attemptsMap.has(aId)) {
    attemptsMap.set(aId, new Set());
  }

  const sockets = attemptsMap.get(aId);
  const wasAlreadyOnline = sockets.size > 0;
  sockets.add(sId);
  socketIndex.set(sId, { examId: eId, attemptId: aId });

  return { wasAlreadyOnline, isOnline: true };
}

/**
 * Remove a socketId from presence tracking on disconnect.
 * Returns { examId, attemptId, stillOnline } or null if socket was not tracked.
 */
function markOffline(socketId) {
  const sId = String(socketId);
  const entry = socketIndex.get(sId);
  if (!entry) return null;

  socketIndex.delete(sId);
  const { examId, attemptId } = entry;
  const attemptsMap = examPresence.get(examId);
  if (!attemptsMap) {
    return { examId, attemptId, stillOnline: false };
  }

  const sockets = attemptsMap.get(attemptId);
  if (sockets) {
    sockets.delete(sId);
    if (sockets.size === 0) {
      attemptsMap.delete(attemptId);
      if (attemptsMap.size === 0) {
        examPresence.delete(examId);
      }
      return { examId, attemptId, stillOnline: false };
    }
    return { examId, attemptId, stillOnline: true };
  }

  return { examId, attemptId, stillOnline: false };
}

/**
 * Check if an attempt currently has at least one active socket.
 */
function isAttemptOnline(examId, attemptId) {
  const attemptsMap = examPresence.get(String(examId));
  if (!attemptsMap) return false;
  const sockets = attemptsMap.get(String(attemptId));
  return Boolean(sockets && sockets.size > 0);
}

/**
 * Return a Set of online attemptIds for a given exam.
 */
function getOnlineAttemptIds(examId) {
  const attemptsMap = examPresence.get(String(examId));
  if (!attemptsMap) return new Set();
  return new Set(attemptsMap.keys());
}

/**
 * Clear all presence state (primarily for tests).
 */
function clearAll() {
  examPresence.clear();
  socketIndex.clear();
}

module.exports = {
  markOnline,
  markOffline,
  isAttemptOnline,
  getOnlineAttemptIds,
  clearAll,
};
