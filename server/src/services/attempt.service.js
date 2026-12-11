const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const ExamAttempt = require('../models/ExamAttempt');
const AppError = require('../utils/AppError');
const emitter = require('../sockets/emitter');

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shuffle options for a question while preserving deterministic mapping for grading.
 */
function shuffleQuestionOptions(question, shouldShuffle = true) {
  const originalOptions = Array.isArray(question.options) ? question.options : [];
  const baseOrder = originalOptions.map((_, idx) => idx);
  const optionOrder = shouldShuffle ? shuffleArray(baseOrder) : baseOrder;
  const options = optionOrder.map((origIdx) => originalOptions[origIdx]);
  const correctAnswer = optionOrder.indexOf(question.correctAnswer);

  return {
    options,
    optionOrder,
    correctAnswer,
  };
}

/**
 * Serialize an ExamAttempt for a student response.
 * STRICT SECURITY RULE: Never expose correctAnswer or explanation while status === 'in_progress'.
 */
function serializeAttemptForStudent(attemptDoc, examDoc = null) {
  const attempt = typeof attemptDoc.toObject === 'function' ? attemptDoc.toObject() : attemptDoc;
  const exam = examDoc || attempt.exam;

  const answerMap = new Map(
    (attempt.answers || []).map((ans) => [String(ans.questionId), ans.selectedOption])
  );

  const serverTime = new Date();
  const expiresAtDate = new Date(attempt.expiresAt);
  const remainingSeconds =
    attempt.status === 'in_progress'
      ? Math.max(0, Math.floor((expiresAtDate.getTime() - serverTime.getTime()) / 1000))
      : 0;

  const isInProgress = attempt.status === 'in_progress';

  const questions = (attempt.questions || []).map((q) => {
    const selectedOption = answerMap.has(String(q.questionId))
      ? answerMap.get(String(q.questionId))
      : null;

    if (isInProgress) {
      return {
        questionId: q.questionId,
        content: q.content,
        options: q.options,
        difficulty: q.difficulty,
        selectedOption,
      };
    }

    return {
      questionId: q.questionId,
      content: q.content,
      options: q.options,
      difficulty: q.difficulty,
      selectedOption,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      isCorrect: selectedOption !== null && selectedOption === q.correctAnswer,
    };
  });

  const examPayload =
    exam && typeof exam === 'object' && exam.title
      ? {
          _id: exam._id,
          title: exam.title,
          roomCode: exam.roomCode,
          durationMinutes: exam.durationMinutes,
          passingScore: exam.passingScore,
          maxTabSwitches: exam.maxTabSwitches,
          maxViolations: exam.maxViolations ?? exam.maxTabSwitches ?? 3,
          shuffleOptions: exam.shuffleOptions !== false,
          subject: exam.subject,
        }
      : { _id: attempt.exam };

  const teacherWarnings = (attempt.violationLogs || []).filter(
    (l) => l.type === 'teacher_warning'
  );
  const latestTeacherWarning =
    teacherWarnings.length > 0
      ? {
          message: teacherWarnings[teacherWarnings.length - 1].message,
          timestamp:
            teacherWarnings[teacherWarnings.length - 1].timestamp ||
            teacherWarnings[teacherWarnings.length - 1].occurredAt,
        }
      : null;

  const response = {
    _id: attempt._id,
    exam: examPayload,
    student: attempt.student,
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    serverTime,
    remainingSeconds,
    totalQuestions: attempt.totalQuestions,
    answeredCount: answerMap.size,
    tabSwitchCount: attempt.tabSwitchCount || 0,
    violationCount: attempt.violationCount ?? attempt.tabSwitchCount ?? 0,
    extendedMinutes: attempt.extendedMinutes || 0,
    autoSubmitted: Boolean(attempt.autoSubmitted),
    autoSubmitReason: attempt.autoSubmitReason || null,
    latestTeacherWarning,
    questions,
  };

  if (!isInProgress) {
    response.score = attempt.score;
    response.correctCount = attempt.correctCount;
    response.passed = attempt.passed;
  }

  return response;
}

/**
 * Atomically lock an in-progress attempt, grade answers on server, persist results,
 * and notify the teacher's monitor room.
 */
async function gradeAndFinalizeAttempt(
  attemptId,
  { forcedExpired = false, autoSubmitted = false, autoSubmitReason = null } = {}
) {
  const now = new Date();
  const nextStatus = autoSubmitted ? 'submitted' : forcedExpired ? 'expired' : 'submitted';

  const lockedAttempt = await ExamAttempt.findOneAndUpdate(
    { _id: attemptId, status: 'in_progress' },
    {
      $set: {
        status: nextStatus,
        submittedAt: now,
        autoSubmitted: Boolean(autoSubmitted),
        autoSubmitReason: autoSubmitReason || null,
      },
    },
    { new: true }
  );

  if (!lockedAttempt) {
    const existing = await ExamAttempt.findById(attemptId).populate({
      path: 'exam',
      populate: { path: 'subject', select: 'code name' },
    });
    if (!existing) {
      throw new AppError('Không tìm thấy lượt thi', 404);
    }
    return existing;
  }

  const exam = await Exam.findById(lockedAttempt.exam).populate('subject', 'code name');
  const passingScore = exam ? exam.passingScore : 5;

  const answerMap = new Map(
    lockedAttempt.answers.map((ans) => [String(ans.questionId), ans.selectedOption])
  );

  let correctCount = 0;
  for (const q of lockedAttempt.questions) {
    const selected = answerMap.get(String(q.questionId));
    if (selected !== undefined && selected === q.correctAnswer) {
      correctCount += 1;
    }
  }

  const totalQuestions = lockedAttempt.totalQuestions || lockedAttempt.questions.length || 1;
  const rawScore = (correctCount / totalQuestions) * 10;
  const score = Math.round(rawScore * 100) / 100;
  const passed = score >= passingScore;

  const finalized = await ExamAttempt.findByIdAndUpdate(
    lockedAttempt._id,
    {
      $set: {
        correctCount,
        score,
        passed,
      },
    },
    { new: true }
  ).populate({
    path: 'exam',
    populate: { path: 'subject', select: 'code name' },
  });

  emitter.emitAttemptSubmitted(lockedAttempt.exam, {
    attemptId: String(finalized._id),
    status: finalized.status,
    score: finalized.score,
    correctCount: finalized.correctCount,
    totalQuestions: finalized.totalQuestions,
    passed: finalized.passed,
    submittedAt: finalized.submittedAt,
    autoSubmitted: Boolean(finalized.autoSubmitted),
    autoSubmitReason: finalized.autoSubmitReason || null,
    violationCount: finalized.violationCount ?? finalized.tabSwitchCount ?? 0,
    tabSwitchCount: finalized.tabSwitchCount || 0,
  });

  return finalized;
}

/**
 * Finalize all expired in-progress attempts for a given exam.
 */
async function finalizeExpiredAttemptsForExam(examId) {
  const now = new Date();
  const expiredAttempts = await ExamAttempt.find({
    exam: examId,
    status: 'in_progress',
    expiresAt: { $lte: now },
  }).select('_id');

  for (const item of expiredAttempts) {
    await gradeAndFinalizeAttempt(item._id, {
      autoSubmitted: true,
      autoSubmitReason: 'timeout',
    });
  }
}

async function sampleQuestionsByDifficulty(subjectId, difficulty, count) {
  if (!count || count <= 0) return [];
  const sampled = await Question.aggregate([
    {
      $match: {
        subject: new mongoose.Types.ObjectId(subjectId),
        difficulty,
      },
    },
    { $sample: { size: count } },
  ]);

  if (sampled.length < count) {
    throw new AppError(
      `Ngân hàng câu hỏi không đủ số lượng mức '${difficulty}' (cần ${count}, hiện có ${sampled.length})`,
      400
    );
  }

  return sampled;
}

/**
 * Enter an exam room by roomCode. Creates a new attempt or resumes an existing one (F5 recovery).
 */
async function startOrResumeAttempt(roomCode, studentId) {
  if (!roomCode || !String(roomCode).trim()) {
    throw new AppError('Vui lòng nhập mã phòng thi', 400);
  }

  const normalizedCode = String(roomCode).trim().toUpperCase();
  const exam = await Exam.findOne({ roomCode: normalizedCode }).populate('subject', 'code name');
  if (!exam) {
    throw new AppError(`Không tìm thấy phòng thi với mã '${normalizedCode}'`, 404);
  }

  let existing = await ExamAttempt.findOne({ exam: exam._id, student: studentId });
  if (existing) {
    if (existing.status === 'in_progress' && new Date() >= new Date(existing.expiresAt)) {
      existing = await gradeAndFinalizeAttempt(existing._id, {
        autoSubmitted: true,
        autoSubmitReason: 'timeout',
      });
    }
    return serializeAttemptForStudent(existing, exam);
  }

  if (!exam.isOpen) {
    throw new AppError('Phòng thi hiện đang đóng, không thể bắt đầu làm bài', 403);
  }

  const cfg = exam.questionConfig || { easy: 0, medium: 0, hard: 0 };
  const [easyQs, mediumQs, hardQs] = await Promise.all([
    sampleQuestionsByDifficulty(exam.subject._id, 'easy', cfg.easy || 0),
    sampleQuestionsByDifficulty(exam.subject._id, 'medium', cfg.medium || 0),
    sampleQuestionsByDifficulty(exam.subject._id, 'hard', cfg.hard || 0),
  ]);

  const combined = shuffleArray([...easyQs, ...mediumQs, ...hardQs]);
  if (combined.length === 0) {
    throw new AppError('Đề thi chưa có câu hỏi nào được cấu hình', 400);
  }

  const shouldShuffleOptions = exam.shuffleOptions !== false;
  const questionSnapshots = combined.map((q) => {
    const shuffled = shuffleQuestionOptions(q, shouldShuffleOptions);
    return {
      questionId: q._id,
      content: q.content,
      options: shuffled.options,
      optionOrder: shuffled.optionOrder,
      difficulty: q.difficulty,
      correctAnswer: shuffled.correctAnswer,
      explanation: q.explanation || '',
    };
  });

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + exam.durationMinutes * 60_000);

  try {
    const attempt = await ExamAttempt.create({
      exam: exam._id,
      student: studentId,
      questions: questionSnapshots,
      answers: [],
      startedAt,
      expiresAt,
      status: 'in_progress',
      totalQuestions: questionSnapshots.length,
    });

    return serializeAttemptForStudent(attempt, exam);
  } catch (err) {
    // Handle concurrent double-click race on unique { exam, student } index
    if (err.code === 11000) {
      let raceAttempt = await ExamAttempt.findOne({ exam: exam._id, student: studentId });
      if (raceAttempt) {
        if (
          raceAttempt.status === 'in_progress' &&
          new Date() >= new Date(raceAttempt.expiresAt)
        ) {
          raceAttempt = await gradeAndFinalizeAttempt(raceAttempt._id, {
            autoSubmitted: true,
            autoSubmitReason: 'timeout',
          });
        }
        return serializeAttemptForStudent(raceAttempt, exam);
      }
    }
    throw err;
  }
}

async function getAttemptById(attemptId, studentId) {
  let attempt = await ExamAttempt.findById(attemptId).populate({
    path: 'exam',
    populate: { path: 'subject', select: 'code name' },
  });

  if (!attempt) {
    throw new AppError('Không tìm thấy lượt thi', 404);
  }

  if (attempt.student.toString() !== String(studentId)) {
    throw new AppError('Bạn không có quyền truy cập lượt thi này', 403);
  }

  if (attempt.status === 'in_progress' && new Date() >= new Date(attempt.expiresAt)) {
    attempt = await gradeAndFinalizeAttempt(attempt._id, {
      autoSubmitted: true,
      autoSubmitReason: 'timeout',
    });
  }

  return serializeAttemptForStudent(attempt, attempt.exam);
}

async function saveAnswer(attemptId, studentId, { questionId, selectedOption }) {
  if (!questionId || selectedOption === undefined || selectedOption === null) {
    throw new AppError('Thiếu questionId hoặc selectedOption', 400);
  }

  const numericOption = Number(selectedOption);
  if (!Number.isInteger(numericOption) || numericOption < 0 || numericOption > 3) {
    throw new AppError('Đáp án lựa chọn phải từ 0 đến 3', 400);
  }

  const attempt = await ExamAttempt.findById(attemptId).populate({
    path: 'exam',
    populate: { path: 'subject', select: 'code name' },
  });

  if (!attempt) {
    throw new AppError('Không tìm thấy lượt thi', 404);
  }

  if (attempt.student.toString() !== String(studentId)) {
    throw new AppError('Bạn không có quyền chỉnh sửa lượt thi này', 403);
  }

  if (attempt.status !== 'in_progress') {
    throw new AppError('Bài thi đã được nộp hoặc hết giờ, không thể sửa đáp án', 400);
  }

  if (new Date() >= new Date(attempt.expiresAt)) {
    const finalized = await gradeAndFinalizeAttempt(attempt._id, {
      autoSubmitted: true,
      autoSubmitReason: 'timeout',
    });
    return {
      saved: false,
      expired: true,
      attempt: serializeAttemptForStudent(finalized, finalized.exam),
    };
  }

  const questionExists = attempt.questions.some(
    (q) => String(q.questionId) === String(questionId)
  );
  if (!questionExists) {
    throw new AppError('Câu hỏi không thuộc đề thi này', 400);
  }

  const existingIndex = attempt.answers.findIndex(
    (ans) => String(ans.questionId) === String(questionId)
  );

  if (existingIndex >= 0) {
    attempt.answers[existingIndex].selectedOption = numericOption;
    attempt.answers[existingIndex].updatedAt = new Date();
  } else {
    attempt.answers.push({
      questionId,
      selectedOption: numericOption,
      updatedAt: new Date(),
    });
  }

  await attempt.save();

  const answeredCount = attempt.answers.length;
  emitter.emitProgressUpdate(attempt.exam._id || attempt.exam, {
    attemptId: String(attempt._id),
    answeredCount,
    totalQuestions: attempt.totalQuestions,
  });

  return {
    saved: true,
    expired: false,
    answeredCount,
    totalQuestions: attempt.totalQuestions,
  };
}

async function submitAttempt(attemptId, studentId) {
  const attempt = await ExamAttempt.findById(attemptId);
  if (!attempt) {
    throw new AppError('Không tìm thấy lượt thi', 404);
  }

  if (attempt.student.toString() !== String(studentId)) {
    throw new AppError('Bạn không có quyền nộp bài thi này', 403);
  }

  const isExpired = new Date() > new Date(attempt.expiresAt);
  const finalized = await gradeAndFinalizeAttempt(attempt._id, {
    autoSubmitted: isExpired,
    autoSubmitReason: isExpired ? 'timeout' : null,
  });

  return serializeAttemptForStudent(finalized, finalized.exam);
}

async function getStudentHistory(studentId) {
  // Auto-finalize any stale expired attempts belonging to this student
  const now = new Date();
  const staleAttempts = await ExamAttempt.find({
    student: studentId,
    status: 'in_progress',
    expiresAt: { $lte: now },
  }).select('_id');

  for (const item of staleAttempts) {
    await gradeAndFinalizeAttempt(item._id, {
      autoSubmitted: true,
      autoSubmitReason: 'timeout',
    });
  }

  const attempts = await ExamAttempt.find({ student: studentId })
    .select('-questions -answers -violationLogs')
    .populate({
      path: 'exam',
      select: 'title roomCode durationMinutes passingScore subject',
      populate: { path: 'subject', select: 'code name' },
    })
    .sort({ createdAt: -1 })
    .lean();

  return attempts;
}

module.exports = {
  shuffleQuestionOptions,
  serializeAttemptForStudent,
  gradeAndFinalizeAttempt,
  finalizeExpiredAttemptsForExam,
  startOrResumeAttempt,
  getAttemptById,
  saveAnswer,
  submitAttempt,
  getStudentHistory,
};
