const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Subject = require('../models/Subject');
const Question = require('../models/Question');
const ExamAttempt = require('../models/ExamAttempt');
const AppError = require('../utils/AppError');
const { generateUniqueRoomCode } = require('../utils/codeGenerator');
const { finalizeExpiredAttemptsForExam } = require('./attempt.service');
const emitter = require('../sockets/emitter');
const presence = require('../sockets/presence');

async function validateQuestionAvailability(subjectId, questionConfig = {}) {
  const easy = Number(questionConfig.easy || 0);
  const medium = Number(questionConfig.medium || 0);
  const hard = Number(questionConfig.hard || 0);

  if (easy < 0 || medium < 0 || hard < 0) {
    throw new AppError('Số lượng câu hỏi mỗi mức độ không được âm', 400);
  }

  const total = easy + medium + hard;
  if (total < 1) {
    throw new AppError('Đề thi phải có ít nhất 1 câu hỏi', 400);
  }

  const rows = await Question.aggregate([
    { $match: { subject: new mongoose.Types.ObjectId(subjectId) } },
    { $group: { _id: '$difficulty', count: { $sum: 1 } } },
  ]);

  const available = { easy: 0, medium: 0, hard: 0 };
  for (const row of rows) {
    if (row._id in available) {
      available[row._id] = row.count;
    }
  }

  const shortages = [];
  if (easy > available.easy) {
    shortages.push(`Dễ (cần ${easy}, có ${available.easy})`);
  }
  if (medium > available.medium) {
    shortages.push(`Trung bình (cần ${medium}, có ${available.medium})`);
  }
  if (hard > available.hard) {
    shortages.push(`Khó (cần ${hard}, có ${available.hard})`);
  }

  if (shortages.length > 0) {
    throw new AppError(
      `Ngân hàng câu hỏi không đủ số lượng: ${shortages.join(', ')}`,
      400
    );
  }

  return { easy, medium, hard };
}

function assertExamAccess(exam, user) {
  if (!exam) {
    throw new AppError('Không tìm thấy phòng thi', 404);
  }
  const ownerId = exam.createdBy._id ? exam.createdBy._id.toString() : exam.createdBy.toString();
  if (user.role !== 'admin' && ownerId !== user._id.toString()) {
    throw new AppError('Bạn không có quyền truy cập phòng thi này', 403);
  }
}

async function listExams(user) {
  const filter = user.role === 'admin' ? {} : { createdBy: user._id };
  const exams = await Exam.find(filter)
    .populate('subject', 'code name')
    .populate('createdBy', 'fullName email')
    .sort({ createdAt: -1 })
    .lean({ virtuals: true });

  const examIds = exams.map((e) => e._id);
  const attemptCounts = await ExamAttempt.aggregate([
    { $match: { exam: { $in: examIds } } },
    { $group: { _id: '$exam', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(attemptCounts.map((item) => [String(item._id), item.count]));

  return exams.map((exam) => ({
    ...exam,
    attemptCount: countMap.get(String(exam._id)) || 0,
  }));
}

async function getExamById(examId, user) {
  const exam = await Exam.findById(examId)
    .populate('subject', 'code name')
    .populate('createdBy', 'fullName email');

  assertExamAccess(exam, user);
  return exam;
}

async function createExam(payload, userId) {
  const {
    title,
    subject,
    durationMinutes,
    questionConfig,
    passingScore,
    maxTabSwitches,
    maxViolations,
    shuffleOptions,
    isOpen,
  } = payload;

  if (!title || !subject || !durationMinutes) {
    throw new AppError('Tên phòng thi, môn học và thời lượng là bắt buộc', 400);
  }

  const subjectExists = await Subject.exists({ _id: subject });
  if (!subjectExists) {
    throw new AppError('Môn học không tồn tại', 404);
  }

  const normalizedConfig = await validateQuestionAvailability(subject, questionConfig);
  const roomCode = await generateUniqueRoomCode(Exam);

  const resolvedMaxViolations =
    maxViolations !== undefined
      ? Number(maxViolations)
      : maxTabSwitches !== undefined
      ? Number(maxTabSwitches)
      : 3;

  const exam = await Exam.create({
    title: String(title).trim(),
    subject,
    createdBy: userId,
    roomCode,
    durationMinutes: Number(durationMinutes),
    questionConfig: normalizedConfig,
    passingScore: passingScore !== undefined ? Number(passingScore) : 5,
    maxTabSwitches: maxTabSwitches !== undefined ? Number(maxTabSwitches) : resolvedMaxViolations,
    maxViolations: resolvedMaxViolations,
    shuffleOptions: typeof shuffleOptions === 'boolean' ? shuffleOptions : true,
    isOpen: typeof isOpen === 'boolean' ? isOpen : true,
  });

  return exam.populate([
    { path: 'subject', select: 'code name' },
    { path: 'createdBy', select: 'fullName email' },
  ]);
}

async function updateExam(examId, payload, user) {
  const exam = await Exam.findById(examId);
  assertExamAccess(exam, user);

  const nextSubject = payload.subject || exam.subject;
  if (payload.subject && String(payload.subject) !== String(exam.subject)) {
    const subjectExists = await Subject.exists({ _id: payload.subject });
    if (!subjectExists) {
      throw new AppError('Môn học không tồn tại', 404);
    }
    exam.subject = payload.subject;
  }

  if (payload.questionConfig !== undefined) {
    exam.questionConfig = await validateQuestionAvailability(nextSubject, payload.questionConfig);
  } else if (payload.subject !== undefined) {
    await validateQuestionAvailability(nextSubject, exam.questionConfig);
  }

  if (payload.title !== undefined) exam.title = String(payload.title).trim();
  if (payload.durationMinutes !== undefined) exam.durationMinutes = Number(payload.durationMinutes);
  if (payload.passingScore !== undefined) exam.passingScore = Number(payload.passingScore);
  if (payload.maxViolations !== undefined) {
    exam.maxViolations = Number(payload.maxViolations);
    exam.maxTabSwitches = Number(payload.maxViolations);
  } else if (payload.maxTabSwitches !== undefined) {
    exam.maxTabSwitches = Number(payload.maxTabSwitches);
    exam.maxViolations = Number(payload.maxTabSwitches);
  }
  if (typeof payload.shuffleOptions === 'boolean') exam.shuffleOptions = payload.shuffleOptions;
  if (typeof payload.isOpen === 'boolean') exam.isOpen = payload.isOpen;

  await exam.save();
  return exam.populate([
    { path: 'subject', select: 'code name' },
    { path: 'createdBy', select: 'fullName email' },
  ]);
}

async function toggleExamOpen(examId, user) {
  const exam = await Exam.findById(examId);
  assertExamAccess(exam, user);

  exam.isOpen = !exam.isOpen;
  await exam.save();

  emitter.emitExamStatusChanged(exam._id, {
    examId: String(exam._id),
    isOpen: exam.isOpen,
  });

  return exam.populate([
    { path: 'subject', select: 'code name' },
    { path: 'createdBy', select: 'fullName email' },
  ]);
}

async function deleteExam(examId, user) {
  const exam = await Exam.findById(examId);
  assertExamAccess(exam, user);

  await Promise.all([
    ExamAttempt.deleteMany({ exam: exam._id }),
    exam.deleteOne(),
  ]);

  return { deletedId: examId };
}

async function getExamMonitorSnapshot(examId, user) {
  const exam = await Exam.findById(examId).populate('subject', 'code name');
  assertExamAccess(exam, user);

  await finalizeExpiredAttemptsForExam(exam._id);

  const attempts = await ExamAttempt.find({ exam: exam._id })
    .select('-questions')
    .populate('student', 'fullName email')
    .sort({ startedAt: -1 })
    .lean();

  const students = attempts.map((att) => ({
    attemptId: String(att._id),
    student: att.student,
    status: att.status,
    isOnline: presence.isAttemptOnline(exam._id, att._id),
    answeredCount: (att.answers || []).length,
    totalQuestions: att.totalQuestions,
    tabSwitchCount: att.tabSwitchCount || 0,
    violationCount: att.violationCount ?? att.tabSwitchCount ?? 0,
    violationLogs: att.violationLogs || [],
    autoSubmitted: Boolean(att.autoSubmitted),
    autoSubmitReason: att.autoSubmitReason || null,
    extendedMinutes: att.extendedMinutes || 0,
    startedAt: att.startedAt,
    expiresAt: att.expiresAt,
    submittedAt: att.submittedAt,
    score: att.score,
    passed: att.passed,
  }));

  return {
    exam: exam.toJSON(),
    students,
  };
}

function buildScoreDistribution(finishedAttempts) {
  const buckets = [
    { key: 'under_5', label: '< 5', count: 0, percentage: 0 },
    { key: '5_to_6_5', label: '5 – 6.5', count: 0, percentage: 0 },
    { key: '6_5_to_8', label: '6.5 – 8', count: 0, percentage: 0 },
    { key: '8_to_10', label: '8 – 10', count: 0, percentage: 0 },
  ];

  for (const att of finishedAttempts) {
    const score = Number(att.score || 0);
    if (score < 5) buckets[0].count += 1;
    else if (score < 6.5) buckets[1].count += 1;
    else if (score < 8) buckets[2].count += 1;
    else buckets[3].count += 1;
  }

  const total = finishedAttempts.length;
  if (total > 0) {
    for (const b of buckets) {
      b.percentage = Math.round((b.count / total) * 10000) / 100;
    }
  }

  return buckets;
}

function buildHardestQuestions(finishedAttempts, limit = 5) {
  const statsMap = new Map();

  for (const att of finishedAttempts) {
    const answerMap = new Map(
      (att.answers || []).map((a) => [String(a.questionId), a.selectedOption])
    );

    for (const q of att.questions || []) {
      const qKey = String(q.questionId);
      if (!statsMap.has(qKey)) {
        statsMap.set(qKey, {
          questionId: qKey,
          content: q.content,
          difficulty: q.difficulty,
          totalAttempts: 0,
          wrongCount: 0,
        });
      }
      const stat = statsMap.get(qKey);
      stat.totalAttempts += 1;
      const selected = answerMap.get(qKey);
      if (selected === undefined || selected !== q.correctAnswer) {
        stat.wrongCount += 1;
      }
    }
  }

  return Array.from(statsMap.values())
    .map((item) => ({
      ...item,
      wrongRate:
        item.totalAttempts > 0
          ? Math.round((item.wrongCount / item.totalAttempts) * 10000) / 100
          : 0,
    }))
    .sort((a, b) => b.wrongRate - a.wrongRate || b.wrongCount - a.wrongCount)
    .slice(0, limit);
}

async function getExamResults(examId, user) {
  const exam = await Exam.findById(examId).populate('subject', 'code name');
  assertExamAccess(exam, user);

  await finalizeExpiredAttemptsForExam(exam._id);

  const attempts = await ExamAttempt.find({ exam: exam._id })
    .populate('student', 'fullName email')
    .sort({ score: -1, submittedAt: 1 })
    .lean();

  const finished = attempts.filter((a) => a.status !== 'in_progress' && a.score !== null);
  const inProgressCount = attempts.filter((a) => a.status === 'in_progress').length;
  const submittedCount = finished.length;

  let averageScore = 0;
  let highestScore = 0;
  let lowestScore = 0;
  let passCount = 0;

  if (submittedCount > 0) {
    const scores = finished.map((a) => a.score);
    const sum = scores.reduce((acc, val) => acc + val, 0);
    averageScore = Math.round((sum / submittedCount) * 100) / 100;
    highestScore = Math.max(...scores);
    lowestScore = Math.min(...scores);
    passCount = finished.filter((a) => a.passed).length;
  }

  const passRate =
    submittedCount > 0 ? Math.round((passCount / submittedCount) * 10000) / 100 : 0;

  const scoreDistribution = buildScoreDistribution(finished);
  const hardestQuestions = buildHardestQuestions(finished, 5);

  return {
    exam: exam.toJSON(),
    summary: {
      totalAttempts: attempts.length,
      submittedCount,
      inProgressCount,
      averageScore,
      highestScore,
      lowestScore,
      passCount,
      passRate,
    },
    scoreDistribution,
    hardestQuestions,
    attempts: attempts.map((att) => ({
      attemptId: String(att._id),
      student: att.student,
      status: att.status,
      score: att.score,
      correctCount: att.correctCount,
      totalQuestions: att.totalQuestions,
      passed: att.passed,
      tabSwitchCount: att.tabSwitchCount || 0,
      violationCount: att.violationCount ?? att.tabSwitchCount ?? 0,
      violationLogs: att.violationLogs || [],
      autoSubmitted: Boolean(att.autoSubmitted),
      autoSubmitReason: att.autoSubmitReason || null,
      extendedMinutes: att.extendedMinutes || 0,
      startedAt: att.startedAt,
      submittedAt: att.submittedAt,
    })),
  };
}

async function getAttemptViolationTimeline(examId, attemptId, user) {
  const exam = await Exam.findById(examId).select('createdBy title roomCode maxViolations maxTabSwitches');
  assertExamAccess(exam, user);

  const attempt = await ExamAttempt.findOne({ _id: attemptId, exam: examId })
    .select('student status tabSwitchCount violationCount violationLogs autoSubmitted autoSubmitReason extendedMinutes startedAt submittedAt')
    .populate('student', 'fullName email')
    .lean();

  if (!attempt) {
    throw new AppError('Không tìm thấy lượt thi trong phòng thi này', 404);
  }

  return {
    exam: {
      _id: exam._id,
      title: exam.title,
      roomCode: exam.roomCode,
      maxViolations: exam.maxViolations ?? exam.maxTabSwitches ?? 3,
    },
    attemptId: String(attempt._id),
    student: attempt.student,
    status: attempt.status,
    tabSwitchCount: attempt.tabSwitchCount || 0,
    violationCount: attempt.violationCount ?? attempt.tabSwitchCount ?? 0,
    violationLogs: attempt.violationLogs || [],
    autoSubmitted: Boolean(attempt.autoSubmitted),
    autoSubmitReason: attempt.autoSubmitReason || null,
    extendedMinutes: attempt.extendedMinutes || 0,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
  };
}

async function reopenAttempt(
  examId,
  attemptId,
  { extraMinutes = 10, resetViolations = true } = {},
  user
) {
  const exam = await Exam.findById(examId).select('createdBy title roomCode');
  assertExamAccess(exam, user);

  const minutes = Number(extraMinutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    throw new AppError('Thời gian khôi phục thêm phải từ 1 đến 180 phút', 400);
  }

  const attempt = await ExamAttempt.findOne({ _id: attemptId, exam: examId })
    .select('-questions')
    .populate('student', 'fullName email');

  if (!attempt) {
    throw new AppError('Không tìm thấy lượt thi trong phòng thi này', 404);
  }

  if (attempt.status === 'in_progress') {
    throw new AppError('Lượt thi này vẫn đang trong trạng thái làm bài', 400);
  }

  const now = new Date();
  const newExpiresAt = new Date(now.getTime() + minutes * 60_000);
  const shouldReset = resetViolations !== false;
  const logMessage = `Giảng viên khôi phục bài thi (+${minutes} phút${
    shouldReset ? ', đặt lại vi phạm về 0' : ''
  })`;

  const updateSet = {
    status: 'in_progress',
    submittedAt: null,
    score: null,
    correctCount: 0,
    passed: false,
    autoSubmitted: false,
    autoSubmitReason: null,
    expiresAt: newExpiresAt,
  };

  if (shouldReset) {
    updateSet.violationCount = 0;
    updateSet.tabSwitchCount = 0;
  }

  const updated = await ExamAttempt.findByIdAndUpdate(
    attempt._id,
    {
      $set: updateSet,
      $inc: { extendedMinutes: minutes },
      $push: {
        violationLogs: {
          type: 'attempt_reopened',
          message: logMessage,
          timestamp: now,
        },
      },
    },
    { new: true }
  )
    .select('-questions')
    .populate('student', 'fullName email')
    .lean();

  const studentId = updated.student?._id || updated.student;
  const rowPayload = {
    attemptId: String(updated._id),
    student: updated.student,
    status: updated.status,
    isOnline: presence.isAttemptOnline(examId, updated._id),
    answeredCount: (updated.answers || []).length,
    totalQuestions: updated.totalQuestions,
    tabSwitchCount: updated.tabSwitchCount || 0,
    violationCount: updated.violationCount ?? 0,
    violationLogs: updated.violationLogs || [],
    autoSubmitted: false,
    autoSubmitReason: null,
    extendedMinutes: updated.extendedMinutes || 0,
    startedAt: updated.startedAt,
    expiresAt: updated.expiresAt,
    submittedAt: null,
    score: null,
    passed: false,
  };

  emitter.emitStudentStatus(examId, rowPayload);
  emitter.emitAttemptReopened(
    examId,
    updated._id,
    {
      attemptId: String(updated._id),
      examId: String(exam._id),
      roomCode: exam.roomCode,
      examTitle: exam.title,
      extraMinutes: minutes,
      expiresAt: updated.expiresAt,
      message: logMessage,
    },
    studentId
  );

  return rowPayload;
}

async function allowRetakeAttempt(examId, attemptId, user) {
  const exam = await Exam.findById(examId).select('createdBy title roomCode isOpen');
  assertExamAccess(exam, user);

  const attempt = await ExamAttempt.findOne({ _id: attemptId, exam: examId }).select(
    '_id student'
  );
  if (!attempt) {
    throw new AppError('Không tìm thấy lượt thi trong phòng thi này', 404);
  }

  const studentId = attempt.student;
  await attempt.deleteOne();

  emitter.emitAttemptRemoved(
    examId,
    attempt._id,
    {
      attemptId: String(attempt._id),
      examId: String(exam._id),
      roomCode: exam.roomCode,
      examTitle: exam.title,
      examIsOpen: exam.isOpen,
      message: `Giảng viên đã cho phép bạn thi lại phòng ${exam.roomCode} từ đầu.`,
    },
    studentId
  );

  return {
    deletedAttemptId: String(attempt._id),
    examIsOpen: exam.isOpen,
  };
}

module.exports = {
  validateQuestionAvailability,
  assertExamAccess,
  listExams,
  getExamById,
  createExam,
  updateExam,
  toggleExamOpen,
  deleteExam,
  getExamMonitorSnapshot,
  getExamResults,
  getAttemptViolationTimeline,
  reopenAttempt,
  allowRetakeAttempt,
};
