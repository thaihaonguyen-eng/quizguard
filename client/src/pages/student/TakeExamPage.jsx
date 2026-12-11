import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Wifi,
  WifiOff,
  Maximize2,
  Megaphone,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { attemptApi } from '../../api/attempt.api';
import { useExamSocket } from '../../hooks/useExamSocket';
import { useExamSecurity } from '../../hooks/useExamSecurity';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import CountdownTimer from '../../components/exam/CountdownTimer';
import QuestionNavigator from '../../components/exam/QuestionNavigator';
import ViolationBanner from '../../components/exam/ViolationBanner';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const DIFFICULTY_LABEL = {
  easy: { text: 'Dễ', color: 'emerald' },
  medium: { text: 'Trung bình', color: 'amber' },
  hard: { text: 'Khó', color: 'rose' },
};

export default function TakeExamPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saveState, setSaveState] = useState('idle');
  const [violationCount, setViolationCount] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [lastViolationMsg, setLastViolationMsg] = useState('');

  // Two-way teacher -> student states
  const [teacherWarningModal, setTeacherWarningModal] = useState(null);
  const [latestTeacherWarning, setLatestTeacherWarning] = useState(null);
  const [timeExtendedToast, setTimeExtendedToast] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const isInProgress = attempt?.status === 'in_progress';
  const { socket, isConnected, socketError } = useExamSocket(Boolean(isInProgress));

  const exitFullscreenSafely = useCallback(() => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const loadAttempt = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await attemptApi.getById(attemptId);
      if (data.status !== 'in_progress') {
        exitFullscreenSafely();
        navigate(`/student/attempts/${attemptId}/result`, { replace: true });
        return;
      }
      setAttempt(data);
      setViolationCount(data.violationCount ?? data.tabSwitchCount ?? 0);
      setTabSwitchCount(data.tabSwitchCount || 0);
      if (data.latestTeacherWarning) {
        setLatestTeacherWarning(data.latestTeacherWarning);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải bài thi');
    } finally {
      setLoading(false);
    }
  }, [attemptId, navigate, exitFullscreenSafely]);

  useEffect(() => {
    loadAttempt();
    return () => {
      exitFullscreenSafely();
    };
  }, [loadAttempt, exitFullscreenSafely]);

  useEffect(() => {
    if (!socket || !isConnected || !attempt?.exam?._id) return undefined;

    socket.emit('student:join_exam', {
      examId: attempt.exam._id,
      attemptId,
    });

    const handleJoined = (payload) => {
      if (typeof payload?.violationCount === 'number') {
        setViolationCount(payload.violationCount);
      }
      if (typeof payload?.tabSwitchCount === 'number') {
        setTabSwitchCount(payload.tabSwitchCount);
      }
      if (payload?.latestTeacherWarning) {
        setLatestTeacherWarning(payload.latestTeacherWarning);
      }
    };

    const handleViolationRecorded = (payload) => {
      if (typeof payload?.violationCount === 'number') {
        setViolationCount(payload.violationCount);
      }
      if (typeof payload?.tabSwitchCount === 'number') {
        setTabSwitchCount(payload.tabSwitchCount);
      }
    };

    const handleTeacherWarning = (payload) => {
      if (payload?.attemptId && String(payload.attemptId) !== String(attemptId)) return;
      const warningObj = {
        message: payload?.message || 'Vui lòng tuân thủ quy chế phòng thi!',
        teacherName: payload?.teacherName || 'Giảng viên giám sát',
        timestamp: payload?.timestamp || new Date().toISOString(),
      };
      setTeacherWarningModal(warningObj);
      setLatestTeacherWarning(warningObj);
    };

    const handleTimeExtended = (payload) => {
      if (payload?.attemptId && String(payload.attemptId) !== String(attemptId)) return;
      setAttempt((prev) =>
        prev
          ? {
              ...prev,
              expiresAt: payload.expiresAt,
              serverTime: payload.serverTime || new Date().toISOString(),
              extendedMinutes: payload.extendedMinutes,
            }
          : prev
      );
      setTimeExtendedToast(
        payload?.message || `Giảng viên vừa cộng thêm ${payload?.extraMinutes || ''} phút!`
      );
      setTimeout(() => setTimeExtendedToast(''), 5000);
    };

    const handleForceSubmitted = (payload) => {
      if (payload?.attemptId && String(payload.attemptId) !== String(attemptId)) return;
      exitFullscreenSafely();
      navigate(`/student/attempts/${attemptId}/result`, {
        replace: true,
        state: {
          forceSubmitNotice:
            payload?.message || 'Bài thi của bạn đã được hệ thống thu và chấm điểm.',
        },
      });
    };

    const handleSocketError = (payload) => {
      if (payload?.code === 'EXPIRED') {
        exitFullscreenSafely();
        navigate(`/student/attempts/${attemptId}/result`, { replace: true });
      }
    };

    socket.on('student:joined', handleJoined);
    socket.on('student:violation_recorded', handleViolationRecorded);
    socket.on('student:warning', handleTeacherWarning);
    socket.on('student:time_extended', handleTimeExtended);
    socket.on('student:force_submitted', handleForceSubmitted);
    socket.on('exam:error', handleSocketError);

    return () => {
      socket.off('student:joined', handleJoined);
      socket.off('student:violation_recorded', handleViolationRecorded);
      socket.off('student:warning', handleTeacherWarning);
      socket.off('student:time_extended', handleTimeExtended);
      socket.off('student:force_submitted', handleForceSubmitted);
      socket.off('exam:error', handleSocketError);
    };
  }, [socket, isConnected, attempt?.exam?._id, attemptId, navigate, exitFullscreenSafely]);

  const handleViolation = useCallback(
    (type, message) => {
      if (!isInProgress || !attempt?.exam?._id) return;
      setBannerVisible(true);
      setLastViolationMsg(message || 'Phát hiện hành vi vi phạm quy chế phòng thi!');
      setViolationCount((prev) => prev + 1);
      if (type === 'tab_switch' || type === 'window_blur') {
        setTabSwitchCount((prev) => prev + 1);
      }

      if (socket && isConnected) {
        socket.emit('student:violation', {
          examId: attempt.exam._id,
          attemptId,
          type,
          message,
        });
      }
    },
    [isInProgress, attempt?.exam?._id, socket, isConnected, attemptId]
  );

  const { isFullscreen, requestFullscreen, blockedNotice } = useExamSecurity({
    enabled: Boolean(isInProgress),
    onViolation: handleViolation,
    cooldownMs: 1500,
  });

  const handleSelectOption = async (questionId, optionIndex) => {
    if (!isInProgress) return;

    setAttempt((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          String(q.questionId) === String(questionId)
            ? { ...q, selectedOption: optionIndex }
            : q
        ),
      };
    });

    setSaveState('saving');
    try {
      const res = await attemptApi.saveAnswer(attemptId, {
        questionId,
        selectedOption: optionIndex,
      });
      if (res.expired) {
        exitFullscreenSafely();
        navigate(`/student/attempts/${attemptId}/result`, { replace: true });
        return;
      }
      setSaveState('saved');
    } catch (_err) {
      setSaveState('error');
    }
  };

  const handleFinalSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      await attemptApi.submit(attemptId);
      exitFullscreenSafely();
      navigate(`/student/attempts/${attemptId}/result`, { replace: true });
    } catch (err) {
      setError(err.message || 'Không thể nộp bài');
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId, navigate, exitFullscreenSafely]);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải đề thi và đồng bộ thời gian...
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-xl border border-rose-200 p-6 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
        <p className="text-sm text-rose-700 font-medium">{error}</p>
      </div>
    );
  }

  if (!attempt) return null;

  const questions = attempt.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => q.selectedOption !== null && q.selectedOption !== undefined
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const maxViolations = attempt.exam?.maxViolations ?? attempt.exam?.maxTabSwitches ?? 3;
  const diffMeta = DIFFICULTY_LABEL[currentQuestion?.difficulty] || {
    text: '',
    color: 'slate',
  };

  return (
    <div className="space-y-4 select-none">
      {/* Fullscreen prompt if not currently in fullscreen */}
      {!isFullscreen && (
        <div className="rounded-xl bg-indigo-600 text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 text-sm">
            <Maximize2 className="w-4 h-4 shrink-0" />
            <span>
              Kỳ thi yêu cầu bật chế độ <strong>Toàn màn hình (Fullscreen)</strong> để tránh bị
              ghi nhận vi phạm.
            </span>
          </div>
          <button
            type="button"
            onClick={requestFullscreen}
            className="px-3.5 py-1.5 rounded-lg bg-white text-indigo-700 text-xs font-bold hover:bg-indigo-50 shrink-0"
          >
            Bật toàn màn hình ngay
          </button>
        </div>
      )}

      {/* Top Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold">
              {attempt.exam?.roomCode}
            </span>
            <Badge color={isConnected ? 'emerald' : 'amber'}>
              {isConnected ? (
                <>
                  <Wifi className="w-3 h-3" /> Giám sát 2 chiều
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" /> Đang kết nối lại...
                </>
              )}
            </Badge>
            {(attempt.extendedMinutes || 0) > 0 && (
              <Badge color="emerald">+{attempt.extendedMinutes} phút</Badge>
            )}
            <span className="text-xs text-slate-500 flex items-center gap-1">
              {saveState === 'saving' && (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                  Đang lưu nháp...
                </>
              )}
              {saveState === 'saved' && (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Đã tự động lưu
                </>
              )}
              {saveState === 'error' && (
                <span className="text-rose-600">Lỗi lưu nháp, hãy thử chọn lại</span>
              )}
            </span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 mt-1">{attempt.exam?.title}</h1>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <CountdownTimer
            expiresAt={attempt.expiresAt}
            serverTime={attempt.serverTime}
            onExpire={handleFinalSubmit}
          />
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            Nộp bài
          </button>
        </div>
      </div>

      {timeExtendedToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-medium flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{timeExtendedToast}</span>
        </div>
      )}

      {blockedNotice && (
        <div className="p-3 rounded-xl bg-slate-900 text-white text-xs font-medium flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{blockedNotice}</span>
        </div>
      )}

      {(error || socketError) && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error || socketError}
        </div>
      )}

      {latestTeacherWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-400 text-amber-950 text-sm flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <Megaphone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Cảnh báo từ {latestTeacherWarning.teacherName || 'Giảng viên giám sát'}
              </p>
              <p className="text-xs sm:text-sm mt-0.5">{latestTeacherWarning.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLatestTeacherWarning(null)}
            className="text-xs font-semibold text-amber-700 hover:underline shrink-0"
          >
            Ẩn
          </button>
        </div>
      )}

      <ViolationBanner
        violationCount={violationCount}
        tabSwitchCount={tabSwitchCount}
        maxViolations={maxViolations}
        visible={bannerVisible}
        lastViolationMessage={lastViolationMsg}
        onDismiss={() => setBannerVisible(false)}
      />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="lg:col-span-3 space-y-4">
          {currentQuestion && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <span className="text-sm font-bold text-indigo-600">
                  Câu {currentIndex + 1} / {questions.length}
                </span>
                <Badge color={diffMeta.color}>{diffMeta.text}</Badge>
              </div>

              <p className="text-base font-semibold text-slate-900 leading-relaxed">
                {currentQuestion.content}
              </p>

              <div className="space-y-2.5">
                {currentQuestion.options.map((optText, optIdx) => {
                  const isSelected = currentQuestion.selectedOption === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(currentQuestion.questionId, optIdx)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-all flex items-start gap-3 ${
                        isSelected
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-950 ring-1 ring-indigo-600 font-medium'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span className="leading-relaxed">{optText}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Câu trước
                </button>

                <button
                  type="button"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium disabled:opacity-40"
                >
                  Câu tiếp theo
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-20">
          <QuestionNavigator
            questions={questions}
            currentIndex={currentIndex}
            onSelect={(idx) => setCurrentIndex(idx)}
          />

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60"
          >
            Hoàn tất &amp; Nộp bài
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleFinalSubmit}
        loading={submitting}
        variant="primary"
        title="Xác nhận nộp bài thi"
        message={
          unansweredCount > 0
            ? `Bạn vẫn còn ${unansweredCount} câu chưa chọn đáp án. Bạn có chắc chắn muốn nộp bài ngay bây giờ? Sau khi nộp sẽ không thể chỉnh sửa.`
            : `Bạn đã hoàn thành ${answeredCount}/${questions.length} câu hỏi. Xác nhận nộp bài ngay?`
        }
        confirmLabel="Xác nhận nộp bài"
      />

      {/* Teacher direct warning modal */}
      <Modal
        isOpen={Boolean(teacherWarningModal)}
        onClose={() => setTeacherWarningModal(null)}
        title="Thông báo khẩn từ Giảng viên giám sát"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
            <Megaphone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-bold">{teacherWarningModal?.teacherName}</p>
              <p className="leading-relaxed">{teacherWarningModal?.message}</p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTeacherWarningModal(null)}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              Đã hiểu, tiếp tục làm bài
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
