import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Radio,
  Award,
  Users,
  TrendingUp,
  CheckCircle2,
  History,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { examApi } from '../../api/exam.api';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ScoreDistributionChart from '../../components/monitor/ScoreDistributionChart';
import HardestQuestionsTable from '../../components/monitor/HardestQuestionsTable';
import ViolationTimelineModal from '../../components/monitor/ViolationTimelineModal';
import ReopenAttemptModal from '../../components/monitor/ReopenAttemptModal';
import { exportExamResultsToCsv } from '../../utils/csvExport';
import { formatDateTime } from '../../utils/formatTime';

const AUTO_REASON_LABELS = {
  timeout: 'Hết giờ',
  max_violations: 'Quá vi phạm',
  teacher_force_submit: 'Buộc nộp',
};

export default function ExamResultsPage() {
  const { examId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionToast, setActionToast] = useState('');
  const [timelineTarget, setTimelineTarget] = useState(null);
  const [reopenTarget, setReopenTarget] = useState(null);
  const [retakeTarget, setRetakeTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await examApi.getResults(examId);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const handleExportCsv = () => {
    if (!data) return;
    exportExamResultsToCsv(data.exam, data.attempts);
  };

  const handleConfirmReopen = async ({ extraMinutes, resetViolations }) => {
    if (!reopenTarget) return;
    setActionLoading(true);
    setError('');
    try {
      await examApi.reopenAttempt(examId, reopenTarget.attemptId, {
        extraMinutes,
        resetViolations,
      });
      setActionToast(
        `Đã khôi phục bài thi cho ${reopenTarget.student?.fullName} (+${extraMinutes} phút)`
      );
      setReopenTarget(null);
      await fetchResults();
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
      setActionToast(
        res.examIsOpen
          ? `Đã cho phép ${retakeTarget.student?.fullName} thi lại từ đầu`
          : `Đã xóa lượt thi của ${retakeTarget.student?.fullName}. Lưu ý: phòng thi hiện đang đóng, hãy mở phòng nếu cần sinh viên vào lại ngay.`
      );
      setRetakeTarget(null);
      await fetchResults();
    } catch (err) {
      setError(err.message || 'Không thể đặt lại lượt thi');
    } finally {
      setActionLoading(false);
    }
  };

  const exam = data?.exam;
  const summary = data?.summary;
  const attempts = data?.attempts || [];
  const scoreDistribution = data?.scoreDistribution || [];
  const hardestQuestions = data?.hardestQuestions || [];
  const maxViolations = exam?.maxViolations ?? exam?.maxTabSwitches ?? 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/teacher/exams"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại danh sách phòng thi
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            Thống kê phân tích &amp; Kết quả bài thi
          </h1>
          {exam && (
            <p className="text-sm text-slate-500">
              {exam.title} · Mã phòng: <strong className="font-mono">{exam.roomCode}</strong> ·
              Điểm đạt: <strong>{exam.passingScore}/10</strong>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/teacher/exams/${examId}/monitor`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <Radio className="w-4 h-4 text-rose-500" />
            Giám sát trực tiếp
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || attempts.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Xuất bảng điểm CSV
          </button>
        </div>
      </div>

      {actionToast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Đang tải bảng điểm và phân tích dữ liệu...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Đã nộp / Tổng lượt</p>
                <p className="text-2xl font-bold text-slate-900">
                  {summary?.submittedCount ?? 0} / {summary?.totalAttempts ?? 0}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Điểm trung bình</p>
                <p className="text-2xl font-bold text-slate-900">
                  {summary?.averageScore ?? 0}{' '}
                  <span className="text-sm font-normal text-slate-400">/10</span>
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Tỷ lệ đạt</p>
                <p className="text-2xl font-bold text-slate-900">
                  {summary?.passRate ?? 0}%{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({summary?.passCount ?? 0} SV)
                  </span>
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Cao nhất / Thấp nhất</p>
                <p className="text-2xl font-bold text-slate-900">
                  {summary?.highestScore ?? 0} / {summary?.lowestScore ?? 0}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ScoreDistributionChart
              distribution={scoreDistribution}
              passRate={summary?.passRate ?? 0}
            />
            <HardestQuestionsTable questions={hardestQuestions} />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Bảng điểm chi tiết thí sinh</h2>
              <span className="text-xs text-slate-500">{attempts.length} lượt thi</span>
            </div>

            {attempts.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Chưa có sinh viên nào tham gia phòng thi này.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold">STT</th>
                      <th className="px-4 py-3 text-left font-semibold">Sinh viên</th>
                      <th className="px-4 py-3 text-left font-semibold">Trạng thái</th>
                      <th className="px-4 py-3 text-left font-semibold">Câu đúng</th>
                      <th className="px-4 py-3 text-left font-semibold">Điểm</th>
                      <th className="px-4 py-3 text-left font-semibold">Kết quả</th>
                      <th className="px-4 py-3 text-left font-semibold">Vi phạm</th>
                      <th className="px-4 py-3 text-left font-semibold">Nộp bài lúc</th>
                      <th className="px-4 py-3 text-right font-semibold">Nhật ký</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.map((att, idx) => {
                      const vCount = att.violationCount ?? att.tabSwitchCount ?? 0;
                      const exceeded = maxViolations > 0 && vCount >= maxViolations;
                      return (
                        <tr key={att.attemptId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {att.student?.fullName || 'Sinh viên'}
                            </p>
                            <p className="text-xs text-slate-500">{att.student?.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            {att.status === 'in_progress' ? (
                              <Badge color="indigo">Đang thi</Badge>
                            ) : (
                              <Badge color={att.autoSubmitted ? 'amber' : 'emerald'}>
                                {att.autoSubmitReason
                                  ? AUTO_REASON_LABELS[att.autoSubmitReason] || 'Tự động thu'
                                  : att.status === 'expired'
                                  ? 'Hết giờ'
                                  : 'Đã nộp'}
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {att.correctCount ?? 0} / {att.totalQuestions}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            {att.score !== null && att.score !== undefined ? att.score : '—'}
                          </td>
                          <td className="px-4 py-3">
                            {att.status === 'in_progress' ? (
                              <Badge color="slate">Chưa nộp</Badge>
                            ) : att.passed ? (
                              <Badge color="emerald">Đạt</Badge>
                            ) : (
                              <Badge color="rose">Chưa đạt</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <Badge color={exceeded ? 'rose' : vCount > 0 ? 'amber' : 'slate'}>
                              {vCount}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {formatDateTime(att.submittedAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {att.status !== 'in_progress' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setReopenTarget(att)}
                                    title="Khôi phục bài làm cũ"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-semibold transition-colors"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Khôi phục
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRetakeTarget(att)}
                                    title="Cho thi lại từ đầu"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition-colors"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Thi lại
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setTimelineTarget(att)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-medium transition-colors"
                              >
                                <History className="w-3.5 h-3.5" />
                                Timeline
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <ViolationTimelineModal
        isOpen={Boolean(timelineTarget)}
        onClose={() => setTimelineTarget(null)}
        examId={examId}
        attemptId={timelineTarget?.attemptId}
        studentName={timelineTarget?.student?.fullName}
      />

      <ReopenAttemptModal
        isOpen={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        studentName={reopenTarget?.student?.fullName}
        loading={actionLoading}
        onConfirm={handleConfirmReopen}
      />

      <ConfirmDialog
        isOpen={Boolean(retakeTarget)}
        onClose={() => setRetakeTarget(null)}
        onConfirm={handleConfirmRetake}
        loading={actionLoading}
        variant="primary"
        title="Cho phép sinh viên thi lại từ đầu"
        message={`Xác nhận xóa lượt thi cũ của "${retakeTarget?.student?.fullName}" để sinh viên có thể nhập mã phòng và thi lại đề mới?`}
        confirmLabel="Cho thi lại"
      />
    </div>
  );
}
