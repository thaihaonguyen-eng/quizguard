import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Award,
  AlertTriangle,
  Info,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { attemptApi } from '../../api/attempt.api';
import { useExamSocket } from '../../hooks/useExamSocket';
import Badge from '../../components/common/Badge';
import { formatDateTime } from '../../utils/formatTime';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const AUTO_REASON_MESSAGES = {
  timeout: 'Đã hết thời gian làm bài. Hệ thống đã tự động thu bài của bạn.',
  max_violations:
    'Bài thi đã được tự động khóa và nộp do vượt quá số lần vi phạm cho phép.',
  teacher_force_submit: 'Giảng viên giám sát đã thực hiện thu bài của bạn.',
};

export default function AttemptResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reopenNotice, setReopenNotice] = useState(null);
  const [retakeNotice, setRetakeNotice] = useState(null);

  const { socket } = useExamSocket(true);

  useEffect(() => {
    attemptApi
      .getById(attemptId)
      .then((data) => {
        if (data.status === 'in_progress') {
          navigate(`/student/attempts/${attemptId}/take`, { replace: true });
          return;
        }
        setAttempt(data);
      })
      .catch((err) => setError(err.message || 'Không thể tải kết quả bài thi'))
      .finally(() => setLoading(false));
  }, [attemptId, navigate]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleReopened = (payload) => {
      if (payload?.attemptId && String(payload.attemptId) !== String(attemptId)) return;
      setReopenNotice(
        payload?.message ||
          'Giảng viên đã khôi phục bài thi của bạn. Bạn có thể tiếp tục làm bài ngay.'
      );
    };

    const handleRetakeAllowed = (payload) => {
      if (
        attempt?.exam?._id &&
        payload?.examId &&
        String(payload.examId) !== String(attempt.exam._id)
      ) {
        return;
      }
      setRetakeNotice(
        payload?.message || 'Giảng viên đã cho phép bạn thi lại phòng này từ đầu.'
      );
    };

    socket.on('student:attempt_reopened', handleReopened);
    socket.on('student:retake_allowed', handleRetakeAllowed);

    return () => {
      socket.off('student:attempt_reopened', handleReopened);
      socket.off('student:retake_allowed', handleRetakeAllowed);
    };
  }, [socket, attemptId, attempt?.exam?._id]);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải kết quả bài thi...
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-xl border border-rose-200 p-6 text-center text-sm text-rose-700">
        {error || 'Không tìm thấy kết quả bài thi'}
      </div>
    );
  }

  const autoNotice =
    location.state?.forceSubmitNotice ||
    (attempt.autoSubmitted
      ? AUTO_REASON_MESSAGES[attempt.autoSubmitReason] ||
        'Bài thi đã được hệ thống tự động thu và chấm điểm.'
      : '');

  const totalViolations = attempt.violationCount ?? attempt.tabSwitchCount ?? 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/student/history"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Lịch sử thi của tôi
        </Link>
        <Link
          to="/student/join"
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Vào phòng thi khác
        </Link>
      </div>

      {reopenNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <RotateCcw className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Bài thi đã được khôi phục!</p>
              <p className="text-xs sm:text-sm mt-0.5">{reopenNotice}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/attempts/${attemptId}/take`)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
          >
            Tiếp tục làm bài ngay
          </button>
        </div>
      )}

      {retakeNotice && (
        <div className="p-4 rounded-xl bg-indigo-50 border-2 border-indigo-400 text-indigo-950 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Bạn đã được cấp quyền thi lại!</p>
              <p className="text-xs sm:text-sm mt-0.5">{retakeNotice}</p>
            </div>
          </div>
          <Link
            to="/student/join"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 text-center"
          >
            Vào phòng thi lại ngay
          </Link>
        </div>
      )}

      {autoNotice && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <span>{autoNotice}</span>
        </div>
      )}

      {/* Score summary card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="indigo">{attempt.exam?.roomCode}</Badge>
              <Badge color={attempt.passed ? 'emerald' : 'rose'}>
                {attempt.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
              </Badge>
              {attempt.autoSubmitted && <Badge color="amber">Hệ thống thu bài tự động</Badge>}
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{attempt.exam?.title}</h1>
            <p className="text-sm text-slate-500">
              Nộp bài lúc: {formatDateTime(attempt.submittedAt)}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-50 rounded-2xl px-6 py-4 border border-slate-200">
            <Award
              className={`w-10 h-10 ${
                attempt.passed ? 'text-emerald-600' : 'text-rose-500'
              }`}
            />
            <div>
              <p className="text-xs font-medium text-slate-500">Điểm số</p>
              <p className="text-3xl font-bold text-slate-900">
                {attempt.score}{' '}
                <span className="text-base font-normal text-slate-400">/ 10</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-100 text-sm">
          <div>
            <p className="text-xs text-slate-500">Số câu trả lời đúng</p>
            <p className="font-bold text-slate-900 mt-0.5">
              {attempt.correctCount} / {attempt.totalQuestions} câu
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Điểm đạt yêu cầu</p>
            <p className="font-bold text-slate-900 mt-0.5">{attempt.exam?.passingScore} / 10</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Tổng số vi phạm ghi nhận</p>
            <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1">
              {totalViolations > 0 && <AlertTriangle className="w-4 h-4 text-amber-500" />}
              {totalViolations} lần
            </p>
          </div>
        </div>
      </div>

      {/* Detailed question review */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Chi tiết đáp án</h2>
        {(attempt.questions || []).map((q, idx) => (
          <div
            key={q.questionId || idx}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-700">Câu {idx + 1}</span>
              {q.isCorrect ? (
                <Badge color="emerald">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đúng
                </Badge>
              ) : (
                <Badge color="rose">
                  <XCircle className="w-3.5 h-3.5" />{' '}
                  {q.selectedOption === null ? 'Chưa trả lời' : 'Sai'}
                </Badge>
              )}
            </div>

            <p className="text-sm font-semibold text-slate-900 leading-relaxed">{q.content}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, optIdx) => {
                const isCorrectOpt = optIdx === q.correctAnswer;
                const isStudentChoice = optIdx === q.selectedOption;

                let cls = 'bg-slate-50 border-slate-200 text-slate-700';
                if (isCorrectOpt) {
                  cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium';
                } else if (isStudentChoice && !isCorrectOpt) {
                  cls = 'bg-rose-50 border-rose-400 text-rose-900 font-medium';
                }

                return (
                  <div
                    key={optIdx}
                    className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${cls}`}
                  >
                    <span>
                      <strong className="mr-1.5">{OPTION_LETTERS[optIdx]}.</strong>
                      {opt}
                    </span>
                    {isCorrectOpt && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {isStudentChoice && !isCorrectOpt && (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            {q.explanation && (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <strong className="text-slate-800">Giải thích:</strong> {q.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
