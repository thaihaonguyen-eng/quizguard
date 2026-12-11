const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const ExamAttempt = require('../models/ExamAttempt');
const examService = require('../services/exam.service');
const attemptService = require('../services/attempt.service');
const presence = require('./presence');
const emitter = require('./emitter');

const VIOLATION_DEFAULT_MESSAGES = {
  tab_switch: 'Sinh viên chuyển sang tab trình duyệt khác',
  window_blur: 'Cửa sổ làm bài bị mất tiêu điểm',
  exit_fullscreen: 'Sinh viên thoát khỏi chế độ toàn màn hình',
};

function isValidObjectId(id) {
  return Boolean(id && mongoose.Types.ObjectId.isValid(String(id)));
}

function buildStudentStatusPayload(attempt, isOnline) {
  return {
    attemptId: String(attempt._id),
    student: attempt.student,
    isOnline,
    status: attempt.status,
    answeredCount: (attempt.answers || []).length,
    totalQuestions: attempt.totalQuestions,
    tabSwitchCount: attempt.tabSwitchCount || 0,
    violationCount: attempt.violationCount ?? attempt.tabSwitchCount ?? 0,
    violationLogs: attempt.violationLogs || [],
    autoSubmitted: Boolean(attempt.autoSubmitted),
    autoSubmitReason: attempt.autoSubmitReason || null,
    extendedMinutes: attempt.extendedMinutes || 0,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    score: attempt.score,
    passed: attempt.passed,
  };
}

/**
 * Register Socket.io event handlers for two-way exam monitoring and student proctoring.
 */
function registerExamSocketHandlers(_io, socket) {
  const emitSocketError = (message, code = 'SOCKET_ERROR') => {
    socket.emit('exam:error', { message, code });
  };

  async function verifyTeacherExamOwnership(examId, ack) {
    if (!['teacher', 'admin'].includes(socket.user.role)) {
      const msg = 'Chỉ giảng viên hoặc quản trị viên mới có quyền điều khiển phòng thi';
      emitSocketError(msg, 'FORBIDDEN');
      if (typeof ack === 'function') ack({ ok: false, message: msg });
      return null;
    }

    if (!isValidObjectId(examId)) {
      const msg = 'ID phòng thi không hợp lệ';
      emitSocketError(msg, 'INVALID_EXAM_ID');
      if (typeof ack === 'function') ack({ ok: false, message: msg });
      return null;
    }

    const exam = await Exam.findById(examId);
    examService.assertExamAccess(exam, socket.user);
    return exam;
  }

  // ==================== TEACHER MONITOR ROOM ====================

  socket.on('teacher:join_monitor', async (payload = {}) => {
    try {
      if (!['teacher', 'admin'].includes(socket.user.role)) {
        emitSocketError('Chỉ giảng viên hoặc quản trị viên mới được phép giám sát phòng thi', 'FORBIDDEN');
        return;
      }

      const { examId } = payload;
      if (!isValidObjectId(examId)) {
        emitSocketError('ID phòng thi không hợp lệ', 'INVALID_EXAM_ID');
        return;
      }

      const snapshot = await examService.getExamMonitorSnapshot(examId, socket.user);
      await socket.join(emitter.getMonitorRoom(examId));
      socket.emit('monitor:initial_state', snapshot);
    } catch (err) {
      emitSocketError(err.message || 'Không thể tham gia giám sát phòng thi');
    }
  });

  socket.on('teacher:leave_monitor', async (payload = {}) => {
    try {
      const { examId } = payload;
      if (!isValidObjectId(examId)) return;
      await socket.leave(emitter.getMonitorRoom(examId));
    } catch (err) {
      emitSocketError(err.message || 'Không thể rời phòng giám sát');
    }
  });

  // ==================== TEACHER -> STUDENT TWO-WAY CONTROLS ====================

  socket.on('teacher:send_warning', async (payload = {}, ack) => {
    try {
      const { examId, attemptId, message } = payload;
      const exam = await verifyTeacherExamOwnership(examId, ack);
      if (!exam) return;

      if (!isValidObjectId(attemptId)) {
        const msg = 'ID lượt thi không hợp lệ';
        emitSocketError(msg, 'INVALID_ATTEMPT_ID');
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const trimmedMessage = String(message || '').trim();
      if (!trimmedMessage) {
        const msg = 'Vui lòng nhập nội dung cảnh báo';
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const now = new Date();
      const logEntry = {
        type: 'teacher_warning',
        message: trimmedMessage,
        timestamp: now,
      };

      const attempt = await ExamAttempt.findOneAndUpdate(
        { _id: attemptId, exam: examId, status: 'in_progress' },
        { $push: { violationLogs: logEntry } },
        { new: true }
      )
        .select('-questions')
        .populate('student', 'fullName email');

      if (!attempt) {
        const msg = 'Không tìm thấy lượt thi đang diễn ra để gửi cảnh báo';
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const studentId = attempt.student?._id || attempt.student;
      const deliveredOnline = presence.isAttemptOnline(examId, attempt._id);

      emitter.emitStudentWarning(
        attempt._id,
        {
          attemptId: String(attempt._id),
          message: trimmedMessage,
          teacherName: socket.user.fullName,
          timestamp: now,
        },
        studentId
      );

      emitter.emitViolationAlert(examId, {
        attemptId: String(attempt._id),
        student: attempt.student,
        studentName: attempt.student?.fullName || 'Sinh viên',
        violationCount: attempt.violationCount ?? attempt.tabSwitchCount ?? 0,
        tabSwitchCount: attempt.tabSwitchCount || 0,
        maxViolations: exam.maxViolations ?? exam.maxTabSwitches ?? 3,
        isExceeded: false,
        type: 'teacher_warning',
        message: trimmedMessage,
        timestamp: now,
        log: logEntry,
      });

      if (typeof ack === 'function') {
        ack({ ok: true, log: logEntry, deliveredOnline });
      }
    } catch (err) {
      const msg = err.message || 'Không thể gửi cảnh báo';
      emitSocketError(msg);
      if (typeof ack === 'function') ack({ ok: false, message: msg });
    }
  });

  socket.on('teacher:extend_time', async (payload = {}, ack) => {
    try {
      const { examId, attemptId, extraMinutes } = payload;
      const exam = await verifyTeacherExamOwnership(examId, ack);
      if (!exam) return;

      if (!isValidObjectId(attemptId)) {
        const msg = 'ID lượt thi không hợp lệ';
        emitSocketError(msg, 'INVALID_ATTEMPT_ID');
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const minutes = Number(extraMinutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
        const msg = 'Số phút cộng thêm phải từ 1 đến 120 phút';
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const attempt = await ExamAttempt.findOne({
        _id: attemptId,
        exam: examId,
        status: 'in_progress',
      })
        .select('-questions')
        .populate('student', 'fullName email');

      if (!attempt) {
        const msg = 'Không tìm thấy lượt thi đang diễn ra để cộng giờ';
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const now = new Date();
      const baseTime = Math.max(now.getTime(), new Date(attempt.expiresAt).getTime());
      const newExpiresAt = new Date(baseTime + minutes * 60_000);
      const logMessage = `Giảng viên cộng thêm ${minutes} phút làm bài`;
      const logEntry = {
        type: 'time_extended',
        message: logMessage,
        timestamp: now,
      };

      const updated = await ExamAttempt.findByIdAndUpdate(
        attempt._id,
        {
          $set: { expiresAt: newExpiresAt },
          $inc: { extendedMinutes: minutes },
          $push: { violationLogs: logEntry },
        },
        { new: true }
      ).select('expiresAt extendedMinutes');

      emitter.emitTimeExtended(
        examId,
        attempt._id,
        {
          attemptId: String(attempt._id),
          extraMinutes: minutes,
          expiresAt: updated.expiresAt,
          extendedMinutes: updated.extendedMinutes,
          serverTime: now,
          message: logMessage,
          log: logEntry,
        },
        attempt.student?._id || attempt.student
      );

      if (typeof ack === 'function') {
        ack({
          ok: true,
          expiresAt: updated.expiresAt,
          extendedMinutes: updated.extendedMinutes,
        });
      }
    } catch (err) {
      const msg = err.message || 'Không thể cộng thêm giờ';
      emitSocketError(msg);
      if (typeof ack === 'function') ack({ ok: false, message: msg });
    }
  });

  socket.on('teacher:force_submit', async (payload = {}, ack) => {
    try {
      const { examId, attemptId, reason } = payload;
      const exam = await verifyTeacherExamOwnership(examId, ack);
      if (!exam) return;

      if (!isValidObjectId(attemptId)) {
        const msg = 'ID lượt thi không hợp lệ';
        emitSocketError(msg, 'INVALID_ATTEMPT_ID');
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const now = new Date();
      const logMessage = String(reason || '').trim() || 'Giảng viên buộc nộp bài ngay lập tức';
      const logEntry = {
        type: 'force_submitted',
        message: logMessage,
        timestamp: now,
      };

      const activeAttempt = await ExamAttempt.findOneAndUpdate(
        { _id: attemptId, exam: examId, status: 'in_progress' },
        { $push: { violationLogs: logEntry } },
        { new: true }
      ).select('_id student');

      if (!activeAttempt) {
        const msg = 'Lượt thi đã kết thúc hoặc không tồn tại';
        if (typeof ack === 'function') ack({ ok: false, message: msg });
        return;
      }

      const finalized = await attemptService.gradeAndFinalizeAttempt(attemptId, {
        autoSubmitted: true,
        autoSubmitReason: 'teacher_force_submit',
      });

      emitter.emitForceSubmitted(
        attemptId,
        {
          attemptId: String(finalized._id),
          reason: 'teacher_force_submit',
          message: logMessage,
          score: finalized.score,
        },
        activeAttempt.student
      );

      if (typeof ack === 'function') {
        ack({
          ok: true,
          attemptId: String(finalized._id),
          status: finalized.status,
          score: finalized.score,
        });
      }
    } catch (err) {
      const msg = err.message || 'Không thể buộc nộp bài';
      emitSocketError(msg);
      if (typeof ack === 'function') ack({ ok: false, message: msg });
    }
  });

  // ==================== STUDENT ROOM & PROCTORING ====================

  socket.on('student:join_exam', async (payload = {}) => {
    try {
      if (socket.user.role !== 'student') {
        emitSocketError('Chỉ sinh viên mới được phép tham gia làm bài thi', 'FORBIDDEN');
        return;
      }

      const { examId, attemptId } = payload;
      if (!isValidObjectId(examId) || !isValidObjectId(attemptId)) {
        emitSocketError('Thông tin phòng thi hoặc lượt thi không hợp lệ', 'INVALID_IDS');
        return;
      }

      const attempt = await ExamAttempt.findOne({
        _id: attemptId,
        exam: examId,
        student: socket.user._id,
      })
        .select('-questions')
        .populate('student', 'fullName email');

      if (!attempt) {
        emitSocketError('Không tìm thấy lượt thi hợp lệ', 'ATTEMPT_NOT_FOUND');
        return;
      }

      if (
        attempt.status === 'in_progress' &&
        Date.now() >= new Date(attempt.expiresAt).getTime()
      ) {
        await attemptService.gradeAndFinalizeAttempt(attempt._id, {
          autoSubmitted: true,
          autoSubmitReason: 'timeout',
        });
        emitSocketError('Bài thi đã hết giờ', 'EXPIRED');
        return;
      }

      if (attempt.status !== 'in_progress') {
        return;
      }

      await socket.join(emitter.getStudentsRoom(examId));
      await socket.join(emitter.getAttemptRoom(attemptId));
      presence.markOnline(examId, attemptId, socket.id);

      const teacherWarnings = (attempt.violationLogs || []).filter(
        (l) => l.type === 'teacher_warning'
      );
      const latestTeacherWarning =
        teacherWarnings.length > 0 ? teacherWarnings[teacherWarnings.length - 1] : null;

      emitter.emitStudentStatus(examId, buildStudentStatusPayload(attempt, true));
      socket.emit('student:joined', {
        examId: String(examId),
        attemptId: String(attemptId),
        tabSwitchCount: attempt.tabSwitchCount || 0,
        violationCount: attempt.violationCount ?? attempt.tabSwitchCount ?? 0,
        expiresAt: attempt.expiresAt,
        serverTime: new Date(),
        latestTeacherWarning,
      });
    } catch (err) {
      emitSocketError(err.message || 'Không thể kết nối phòng thi');
    }
  });

  const handleStudentViolation = (defaultType) => async (payload = {}) => {
    try {
      if (socket.user.role !== 'student') {
        emitSocketError('Chỉ sinh viên mới được gửi sự kiện giám sát bài thi', 'FORBIDDEN');
        return;
      }

      const { examId, attemptId, type, message } = payload;
      if (!isValidObjectId(examId) || !isValidObjectId(attemptId)) {
        emitSocketError('Thông tin phòng thi hoặc lượt thi không hợp lệ', 'INVALID_IDS');
        return;
      }

      const allowedTypes = ['tab_switch', 'window_blur', 'exit_fullscreen'];
      const violationType = allowedTypes.includes(type) ? type : defaultType;
      const logMessage =
        String(message || '').trim() ||
        VIOLATION_DEFAULT_MESSAGES[violationType] ||
        'Vi phạm quy chế phòng thi';

      const now = new Date();
      const logEntry = {
        type: violationType,
        message: logMessage,
        timestamp: now,
      };

      const incFields = { violationCount: 1 };
      if (violationType === 'tab_switch' || violationType === 'window_blur') {
        incFields.tabSwitchCount = 1;
      }

      const updated = await ExamAttempt.findOneAndUpdate(
        {
          _id: attemptId,
          exam: examId,
          student: socket.user._id,
          status: 'in_progress',
          expiresAt: { $gt: now },
        },
        {
          $inc: incFields,
          $push: { violationLogs: logEntry },
        },
        { new: true }
      )
        .select('-questions')
        .populate('student', 'fullName email');

      if (!updated) {
        return;
      }

      const exam = await Exam.findById(examId).select('maxViolations maxTabSwitches').lean();
      const maxViolations = exam ? exam.maxViolations ?? exam.maxTabSwitches ?? 3 : 3;
      const currentViolations = updated.violationCount ?? updated.tabSwitchCount ?? 0;
      const isExceeded = maxViolations > 0 && currentViolations >= maxViolations;

      let autoSubmitted = false;
      if (isExceeded) {
        const finalized = await attemptService.gradeAndFinalizeAttempt(updated._id, {
          autoSubmitted: true,
          autoSubmitReason: 'max_violations',
        });
        autoSubmitted = true;

        emitter.emitForceSubmitted(updated._id, {
          attemptId: String(updated._id),
          reason: 'max_violations',
          message: `Bạn đã vi phạm quá giới hạn cho phép (${currentViolations}/${maxViolations} lần). Hệ thống đã tự động khóa và thu bài.`,
          score: finalized.score,
        });
      }

      emitter.emitViolationAlert(examId, {
        attemptId: String(updated._id),
        student: updated.student,
        studentName: updated.student?.fullName || socket.user.fullName,
        tabSwitchCount: updated.tabSwitchCount || 0,
        violationCount: currentViolations,
        maxViolations,
        maxTabSwitches: maxViolations,
        isExceeded,
        autoSubmitted,
        type: violationType,
        message: logMessage,
        timestamp: now,
        occurredAt: now,
        log: logEntry,
      });

      socket.emit('student:violation_recorded', {
        tabSwitchCount: updated.tabSwitchCount || 0,
        violationCount: currentViolations,
        maxViolations,
        isExceeded,
        autoSubmitted,
        type: violationType,
      });
    } catch (err) {
      emitSocketError(err.message || 'Không thể ghi nhận vi phạm phòng thi');
    }
  };

  socket.on('student:violation', handleStudentViolation('tab_switch'));
  socket.on('student:tab_switch', handleStudentViolation('tab_switch'));
  socket.on('tab_switch', handleStudentViolation('tab_switch'));
  socket.on('student:exit_fullscreen', handleStudentViolation('exit_fullscreen'));

  socket.on('disconnect', async () => {
    try {
      const info = presence.markOffline(socket.id);
      if (!info || info.stillOnline) return;

      const now = new Date();
      let attempt = await ExamAttempt.findOneAndUpdate(
        {
          _id: info.attemptId,
          status: 'in_progress',
          expiresAt: { $gt: now },
        },
        {
          $push: {
            violationLogs: {
              type: 'disconnected',
              message: 'Sinh viên mất kết nối khỏi phòng thi',
              timestamp: now,
            },
          },
        },
        { new: true }
      )
        .select('-questions')
        .populate('student', 'fullName email')
        .lean();

      if (!attempt) {
        attempt = await ExamAttempt.findById(info.attemptId)
          .select('-questions')
          .populate('student', 'fullName email')
          .lean();
      }

      if (!attempt) return;

      emitter.emitStudentStatus(info.examId, buildStudentStatusPayload(attempt, false));
    } catch (err) {
      console.error('[Socket] Disconnect cleanup error:', err.message);
    }
  });
}

module.exports = { registerExamSocketHandlers };
