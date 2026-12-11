import { Megaphone, Clock, ShieldOff, History, RotateCcw, RefreshCw } from 'lucide-react';
import Badge from '../common/Badge';
import { formatDateTime } from '../../utils/formatTime';

const AUTO_REASON_LABEL = {
  timeout: 'Hết giờ',
  max_violations: 'Quá vi phạm',
  teacher_force_submit: 'Buộc nộp',
};

export default function LiveMonitorTable({
  students = [],
  maxViolations = 3,
  onSendWarning,
  onExtendTime,
  onForceSubmit,
  onReopenAttempt,
  onAllowRetake,
  onViewTimeline,
}) {
  if (students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Chưa có sinh viên nào tham gia phòng thi này.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Sinh viên</th>
              <th className="px-4 py-3 text-left font-semibold">Kết nối</th>
              <th className="px-4 py-3 text-left font-semibold">Tiến độ</th>
              <th className="px-4 py-3 text-left font-semibold">Vi phạm</th>
              <th className="px-4 py-3 text-left font-semibold">Trạng thái</th>
              <th className="px-4 py-3 text-right font-semibold">Điều khiển / Timeline</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((item) => {
              const vCount = item.violationCount ?? item.tabSwitchCount ?? 0;
              const isUnlimited = maxViolations === 0;
              const isExceeded = !isUnlimited && vCount >= maxViolations;
              const isWarn = vCount > 0 && !isExceeded;
              const total = item.totalQuestions || 1;
              const answered = item.answeredCount || 0;
              const pct = Math.min(100, Math.round((answered / total) * 100));
              const isInProgress = item.status === 'in_progress';

              return (
                <tr
                  key={item.attemptId}
                  className={
                    isExceeded
                      ? 'bg-rose-50/70 hover:bg-rose-50'
                      : 'hover:bg-slate-50/80 transition-colors'
                  }
                >
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onViewTimeline?.(item)}
                      className="text-left group"
                    >
                      <p className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {item.student?.fullName || 'Sinh viên'}
                      </p>
                      <p className="text-xs text-slate-500">{item.student?.email}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                        <span>Vào: {formatDateTime(item.startedAt)}</span>
                        {(item.extendedMinutes || 0) > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                            +{item.extendedMinutes} phút
                          </span>
                        )}
                      </div>
                    </button>
                  </td>

                  <td className="px-4 py-3.5">
                    {item.isOnline ? (
                      <Badge color="emerald">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Online
                      </Badge>
                    ) : (
                      <Badge color="slate">
                        <span className="w-2 h-2 rounded-full bg-slate-400" />
                        Offline
                      </Badge>
                    )}
                  </td>

                  <td className="px-4 py-3.5 min-w-[135px]">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">
                        {answered}/{item.totalQuestions} câu
                      </span>
                      <span className="text-slate-500">{pct}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onViewTimeline?.(item)}
                      title="Xem Violation Timeline"
                      className="hover:opacity-85 transition-opacity"
                    >
                      {isExceeded ? (
                        <Badge color="rose">
                          {vCount} / {maxViolations} (Vượt ngưỡng)
                        </Badge>
                      ) : isWarn ? (
                        <Badge color="amber">
                          {isUnlimited ? `${vCount} (∞)` : `${vCount} / ${maxViolations}`}
                        </Badge>
                      ) : (
                        <Badge color="slate">0</Badge>
                      )}
                    </button>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      {isInProgress ? (
                        <Badge color="indigo">Đang làm bài</Badge>
                      ) : (
                        <Badge color={item.autoSubmitted ? 'amber' : 'emerald'}>
                          {item.autoSubmitReason
                            ? AUTO_REASON_LABEL[item.autoSubmitReason] || 'Tự động thu'
                            : item.status === 'expired'
                            ? 'Hết giờ'
                            : 'Đã nộp bài'}
                        </Badge>
                      )}
                      {item.score !== null && item.score !== undefined && (
                        <span
                          className={`text-xs font-bold ${
                            item.passed ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {item.score} / 10
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      {isInProgress ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onSendWarning?.(item)}
                            title="Gửi cảnh báo tức thì"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors"
                          >
                            <Megaphone className="w-3.5 h-3.5" />
                            Cảnh báo
                          </button>
                          <button
                            type="button"
                            onClick={() => onExtendTime?.(item)}
                            title="Cộng thêm thời gian làm bài"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition-colors"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            +Giờ
                          </button>
                          <button
                            type="button"
                            onClick={() => onForceSubmit?.(item)}
                            title="Buộc nộp bài ngay"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors"
                          >
                            <ShieldOff className="w-3.5 h-3.5" />
                            Buộc nộp
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onReopenAttempt?.(item)}
                            title="Khôi phục bài làm cũ kèm thời gian mới"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-semibold transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Khôi phục
                          </button>
                          <button
                            type="button"
                            onClick={() => onAllowRetake?.(item)}
                            title="Xóa lượt thi để sinh viên vào thi lại đề mới từ đầu"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Thi lại
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewTimeline?.(item)}
                        title="Xem lịch sử vi phạm"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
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
    </div>
  );
}
