import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Radio,
  BarChart3,
  Power,
  AlertTriangle,
  Wifi,
  WifiOff,
  CheckCircle2,
} from 'lucide-react';
import { examApi } from '../../api/exam.api';
import { useExamSocket } from '../../hooks/useExamSocket';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import MonitorSummaryCards from '../../components/monitor/MonitorSummaryCards';
import LiveMonitorTable from '../../components/monitor/LiveMonitorTable';
import ViolationTimelineModal from '../../components/monitor/ViolationTimelineModal';
import ReopenAttemptModal from '../../components/monitor/ReopenAttemptModal';
import { formatDateTime } from '../../utils/formatTime';

const WARNING_PRESETS = [
  'Vui lòng tập trung vào màn hình làm bài, không rời tab trình duyệt!',
  'Hệ thống ghi nhận bạn vừa thoát toàn màn hình. Vui lòng bật lại ngay.',
  'Cảnh báo lần cuối trước khi hệ thống khóa bài thi.',
];

const ALERT_TYPE_LABELS = {
  tab_switch: 'Chuyển tab',
  window_blur: 'Mất tiêu điểm cửa sổ',
  exit_fullscreen: 'Thoát toàn màn hình',
  teacher_warning: 'Giảng viên gửi cảnh báo',
};

export default function LiveMonitorPage() {
  const { examId } = useParams();
  const { socket, isConnected, socketError } = useExamSocket(true);

  const [exam, setExam] = useState(null);
  const [students, setStudents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionToast, setActionToast] = useState('');

  // Two-way control modals
  const [warningTarget, setWarningTarget] = useState(null);
  const [warningMessage, setWarningMessage] = useState(WARNING_PRESETS[0]);
  const [extendTarget, setExtendTarget] = useState(null);
  const [extraMinutes, setExtraMinutes] = useState(5);
  const [forceTarget, setForceTarget] = useState(null);
  const [forceReason, setForceReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Violation Timeline & Reopen/Retake Modals
  const [timelineTarget, setTimelineTarget] = useState(null);
  const [reopenTarget, setReopenTarget] = useState(null);
  const [retakeTarget, setRetakeTarget] = useState(null);

  const showToast = (msg) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(''), 3500);
  };

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await examApi.getMonitorSnapshot(examId);
      setExam(data.exam);
      setStudents(data.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  useEffect(() => {
    if (!socket || !examId) return undefined;

    const handleInitialState = (payload) => {
      if (payload?.exam) setExam(payload.exam);
      if (Array.isArray(payload?.students)) setStudents(payload.students);
    };

    const handleStudentStatus = (payload) => {
      if (!payload?.attemptId) return;
      setStudents((prev) => {
        const idx = prev.findIndex((s) => s.attemptId === payload.attemptId);
        if (idx === -1) return [payload, ...prev];
        const next = [...prev];
        next[idx] = { ...next[idx], ...payload };
        return next;
      });
    };

    const handleProgressUpdate = (payload) => {
      if (!payload?.attemptId) return;
      setStudents((prev) =>
        prev.map((s) =>
          s.attemptId === payload.attemptId
            ? {
                ...s,
                answeredCount: payload.answeredCount,
                totalQuestions: payload.totalQuestions ?? s.totalQuestions,
              }
            : s
        )
      );
    };

    const handleViolationAlert = (payload) => {
      if (!payload?.attemptId) return;
      setStudents((prev) =>
        prev.map((s) =>
          s.attemptId === payload.attemptId
            ? {
                ...s,
                tabSwitchCount: payload.tabSwitchCount ?? s.tabSwitchCount,
                violationCount: payload.violationCount ?? s.violationCount,
              }
            : s
        )
      );
      setAlerts((prev) => [payload, ...prev].slice(0, 20));
    };

    const handleTimeExtended = (payload) => {
      if (!payload?.attemptId) return;
      setStudents((prev) =>
        prev.map((s) =>
          s.attemptId === payload.attemptId
            ? {
                ...s,
                expiresAt: payload.expiresAt,
                extendedMinutes: payload.extendedMinutes,
              }
            : s
        )
      );
    };

    const handleAttemptSubmitted = (payload) => {
      if (!payload?.attemptId) return;
      setStudents((prev) =>
        prev.map((s) =>
          s.attemptId === payload.attemptId
            ? {
                ...s,
                status: payload.status,
                score: payload.score,
                passed: payload.passed,
                submittedAt: payload.submittedAt,
                autoSubmitted: payload.autoSubmitted,
                autoSubmitReason: payload.autoSubmitReason,
                totalQuestions: payload.totalQuestions ?? s.totalQuestions,
              }
            : s
        )
      );
    };

    const handleExamStatusChanged = (payload) => {
      if (payload?.examId === examId) {
        setExam((prev) => (prev ? { ...prev, isOpen: payload.isOpen } : prev));
      }
    };

    const handleAttemptRemoved = (payload) => {
      if (!payload?.attemptId) return;
      setStudents((prev) => prev.filter((s) => s.attemptId !== payload.attemptId));
    };

    socket.on('monitor:initial_state', handleInitialState);
    socket.on('monitor:student_status', handleStudentStatus);
    socket.on('monitor:progress_update', handleProgressUpdate);
    socket.on('monitor:violation_alert', handleViolationAlert);
    socket.on('monitor:time_extended', handleTimeExtended);
    socket.on('monitor:attempt_submitted', handleAttemptSubmitted);
    socket.on('monitor:exam_status_changed', handleExamStatusChanged);
    socket.on('monitor:attempt_removed', handleAttemptRemoved);

    if (isConnected) {
      socket.emit('teacher:join_monitor', { examId });
    }

    return () => {
      socket.emit('teacher:leave_monitor', { examId });
      socket.off('monitor:initial_state', handleInitialState);
      socket.off('monitor:student_status', handleStudentStatus);
      socket.off('monitor:progress_update', handleProgressUpdate);
      socket.off('monitor:violation_alert', handleViolationAlert);
      socket.off('monitor:time_extended', handleTimeExtended);
      socket.off('monitor:attempt_submitted', handleAttemptSubmitted);
      socket.off('monitor:exam_status_changed', handleExamStatusChanged);
      socket.off('monitor:attempt_removed', handleAttemptRemoved);
    };
  }, [socket, isConnected, examId]);

  const handleToggleOpen = async () => {
    try {
      const updated = await examApi.toggleOpen(examId);
      setExam(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitWarning = (e) => {
    e.preventDefault();
    if (!socket || !warningTarget || !warningMessage.trim()) return;
    setActionLoading(true);
    socket.emit(
      'teacher:send_warning',
      {
        examId,
        attemptId: warningTarget.attemptId,
        message: warningMessage.trim(),
      },
      (ack) => {
        setActionLoading(false);
        if (ack?.ok) {
          showToast(
            ack.deliveredOnline
              ? `Đã gửi cảnh báo tức thì tới ${warningTarget.student?.fullName}`
              : `Đã lưu cảnh báo cho ${warningTarget.student?.fullName} (sinh viên đang Offline — sẽ thấy khi mở lại bài thi)`
          );
          setWarningTarget(null);
        } else {
          setError(ack?.message || 'Không thể gửi cảnh báo');
        }
      }
    );
  };

  const handleSubmitExtend = (e) => {
    e.preventDefault();
    if (!socket || !extendTarget) return;
    setActionLoading(true);
    socket.emit(
      'teacher:extend_time',
      {
        examId,
        attemptId: extendTarget.attemptId,
        extraMinutes: Number(extraMinutes),
      },
      (ack) => {
        setActionLoading(false);
        if (ack?.ok) {
          showToast(
            `Đã cộng thêm ${extraMinutes} phút cho ${extendTarget.student?.fullName}`
          );
          setExtendTarget(null);
        } else {
          setError(ack?.message || 'Không thể cộng thêm giờ');
        }
      }
    );
  };

  const handleConfirmForceSubmit = () => {
    if (!socket || !forceTarget) return;
    setActionLoading(true);
    socket.emit(
      'teacher:force_submit',
      {
        examId,
        attemptId: forceTarget.attemptId,
        reason: forceReason.trim() || undefined,
      },
      (ack) => {
        setActionLoading(false);
        if (ack?.ok) {
          showToast(`Đã buộc nộp bài của ${forceTarget.student?.fullName}`);
          setForceTarget(null);
          setForceReason('');
        } else {
          setError(ack?.message || 'Không thể buộc nộp bài');
        }
      }
    );
  };

  const handleConfirmReopen = async ({ extraMinutes: mins, resetViolations }) => {
    if (!reopenTarget) return;
    setActionLoading(true);
    setError('');
    try {
      const updatedRow = await examApi.reopenAttempt(examId, reopenTarget.attemptId, {
        extraMinutes: mins,
        resetViolations,
      });
      setStudents((prev) =>
        prev.map((s) => (s.attemptId === updatedRow.attemptId ? { ...s, ...updatedRow } : s))
      );
      showToast(`Đã khôi phục bài thi cho ${reopenTarget.student?.fullName} (+${mins} phút)`);
      setReopenTarget(null);
    } catch (err) {
      setError(err.message || 'Không thể khôi phục bài thi');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmRetake = async () => {
    if (!retakeTarget) return;
    setActionLoading(true);
    setError('');
    try {
      const res = await examApi.allowRetake(examId, retakeTarget.attemptId);
      setStudents((prev) => prev.filter((s) => s.attemptId !== retakeTarget.attemptId));
      showToast(
        res.examIsOpen
          ? `Đã cho phép ${retakeTarget.student?.fullName} thi lại từ đầu`
          : `Đã xóa lượt thi của ${retakeTarget.student?.fullName}. Lưu ý: hãy mở phòng thi để sinh viên vào lại.`
      );
      setRetakeTarget(null);
    } catch (err) {
      setError(err.message || 'Không thể đặt lại lượt thi');
    } finally {
      setActionLoading(false);
    }
  };

  const maxViolations = exam?.maxViolations ?? exam?.maxTabSwitches ?? 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/teacher/exams"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại danh sách phòng thi
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Radio className="w-5 h-5 text-rose-500 animate-pulse" />
              Giám sát phòng thi trực tiếp
            </h1>
            {exam && (
              <>
                <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white font-mono text-xs font-bold">
                  {exam.roomCode}
                </span>
                <Badge color={exam.isOpen ? 'emerald' : 'slate'}>
                  {exam.isOpen ? 'Đang mở' : 'Đang đóng'}
                </Badge>
              </>
            )}
            <Badge color={isConnected ? 'emerald' : 'rose'}>
              {isConnected ? (
                <>
                  <Wifi className="w-3.5 h-3.5" /> Socket 2 chiều
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" /> Mất kết nối
                </>
              )}
            </Badge>
          </div>
          {exam && (
            <p className="text-sm text-slate-500">
              {exam.title} · {exam.subject?.code} — {exam.subject?.name} · Ngưỡng vi phạm:{' '}
              <strong>
                {maxViolations === 0 ? 'Không giới hạn' : `${maxViolations} lần (tự thu bài)`}
              </strong>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {exam && (
            <button
              type="button"
              onClick={handleToggleOpen}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                exam.isOpen
                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <Power className="w-4 h-4" />
              {exam.isOpen ? 'Đóng phòng thi' : 'Mở lại phòng thi'}
            </button>
          )}
          <Link
            to={`/teacher/exams/${examId}/results`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            Thống kê &amp; Xuất CSV
          </Link>
        </div>
      </div>

      {actionToast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {(error || socketError) && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error || socketError}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Đang tải dữ liệu giám sát...
        </div>
      ) : (
        <>
          <MonitorSummaryCards students={students} maxViolations={maxViolations} />

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            <div className="xl:col-span-3">
              <LiveMonitorTable
                students={students}
                maxViolations={maxViolations}
                onSendWarning={(item) => {
                  setWarningTarget(item);
                  setWarningMessage(WARNING_PRESETS[0]);
                }}
                onExtendTime={(item) => {
                  setExtendTarget(item);
                  setExtraMinutes(5);
                }}
                onForceSubmit={(item) => {
                  setForceTarget(item);
                  setForceReason('');
                }}
                onReopenAttempt={(item) => setReopenTarget(item)}
                onAllowRetake={(item) => setRetakeTarget(item)}
                onViewTimeline={(item) => setTimelineTarget(item)}
              />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm h-fit">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Nhật ký sự kiện tức thì
              </h2>
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Chưa ghi nhận cảnh báo vi phạm nào trong phiên giám sát hiện tại. Bấm vào tên
                  sinh viên hoặc nút Timeline để xem chi tiết lịch sử trước đó.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                  {alerts.map((alert, idx) => (
                    <div
                      key={`${alert.attemptId}-${idx}`}
                      className={`p-3 rounded-lg border text-xs ${
                        alert.isExceeded
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : alert.type === 'teacher_warning'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <p className="font-semibold">
                        {alert.studentName || alert.student?.fullName}
                      </p>
                      <p className="mt-0.5 font-medium">
                        {ALERT_TYPE_LABELS[alert.type] || alert.type}
                        {alert.type !== 'teacher_warning' && (
                          <>
                            {' '}
                            · Vi phạm{' '}
                            <strong>
                              {alert.violationCount ?? alert.tabSwitchCount}
                              {maxViolations > 0 ? `/${maxViolations}` : ''}
                            </strong>
                          </>
                        )}
                      </p>
                      {alert.message && (
                        <p className="mt-0.5 opacity-90">{alert.message}</p>
                      )}
                      <p className="text-[11px] opacity-75 mt-1">
                        {formatDateTime(alert.timestamp || alert.occurredAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Modal gửi cảnh báo */}
      <Modal
        isOpen={Boolean(warningTarget)}
        onClose={() => setWarningTarget(null)}
        title={`Gửi cảnh báo tới ${warningTarget?.student?.fullName || ''}`}
      >
        <form onSubmit={handleSubmitWarning} className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Mẫu cảnh báo nhanh:</p>
            <div className="flex flex-wrap gap-1.5">
              {WARNING_PRESETS.map((preset, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setWarningMessage(preset)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nội dung cảnh báo hiển thị ngay trên màn hình sinh viên
            </label>
            <textarea
              required
              rows={3}
              value={warningMessage}
              onChange={(e) => setWarningMessage(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setWarningTarget(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60"
            >
              {actionLoading ? 'Đang gửi...' : 'Gửi cảnh báo ngay'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal cộng thêm giờ */}
      <Modal
        isOpen={Boolean(extendTarget)}
        onClose={() => setExtendTarget(null)}
        title={`Cộng thêm giờ — ${extendTarget?.student?.fullName || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitExtend} className="space-y-4">
          <p className="text-sm text-slate-600">
            Đồng hồ đếm ngược trên màn hình sinh viên sẽ tự động cập nhật ngay lập tức.
          </p>
          <div className="flex items-center gap-2">
            {[3, 5, 10, 15].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setExtraMinutes(m)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  Number(extraMinutes) === m
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                +{m} phút
              </button>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Số phút cộng thêm (1–120)
            </label>
            <input
              type="number"
              required
              min={1}
              max={120}
              value={extraMinutes}
              onChange={(e) => setExtraMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setExtendTarget(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
            >
              {actionLoading ? 'Đang cập nhật...' : 'Xác nhận cộng giờ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Dialog buộc nộp bài */}
      <ConfirmDialog
        isOpen={Boolean(forceTarget)}
        onClose={() => setForceTarget(null)}
        onConfirm={handleConfirmForceSubmit}
        loading={actionLoading}
        title="Buộc nộp bài ngay lập tức"
        message={`Bạn có chắc chắn muốn khóa lượt thi và chấm điểm ngay đối với "${forceTarget?.student?.fullName}"? Sinh viên sẽ bị thoát khỏi trang làm bài ngay lập tức.`}
        confirmLabel="Buộc nộp bài"
      />

      {/* Modal xem Violation Timeline */}
      <ViolationTimelineModal
        isOpen={Boolean(timelineTarget)}
        onClose={() => setTimelineTarget(null)}
        examId={examId}
        attemptId={timelineTarget?.attemptId}
        studentName={timelineTarget?.student?.fullName}
      />

      {/* Modal khôi phục bài thi */}
      <ReopenAttemptModal
        isOpen={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        studentName={reopenTarget?.student?.fullName}
        loading={actionLoading}
        onConfirm={handleConfirmReopen}
      />

      {/* Dialog cho phép thi lại từ đầu */}
      <ConfirmDialog
        isOpen={Boolean(retakeTarget)}
        onClose={() => setRetakeTarget(null)}
        onConfirm={handleConfirmRetake}
        loading={actionLoading}
        variant="primary"
        title="Cho phép sinh viên thi lại từ đầu"
        message={`Xác nhận xóa lượt thi cũ của "${retakeTarget?.student?.fullName}" để sinh viên có thể nhập mã phòng và rút bộ đề mới từ đầu?`}
        confirmLabel="Cho thi lại"
      />
    </div>
  );
}
