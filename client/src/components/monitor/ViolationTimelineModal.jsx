import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Maximize2,
  WifiOff,
  Megaphone,
  Clock,
  ShieldAlert,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { examApi } from '../../api/exam.api';
import Modal from '../common/Modal';
import Badge from '../common/Badge';
import { formatDateTime } from '../../utils/formatTime';

const LOG_META = {
  tab_switch: {
    label: 'Chuyển tab trình duyệt',
    color: 'amber',
    dotClass: 'bg-amber-500',
    icon: EyeOff,
  },
  window_blur: {
    label: 'Rời cửa sổ làm bài',
    color: 'amber',
    dotClass: 'bg-amber-500',
    icon: EyeOff,
  },
  exit_fullscreen: {
    label: 'Thoát toàn màn hình',
    color: 'rose',
    dotClass: 'bg-rose-500',
    icon: Maximize2,
  },
  disconnected: {
    label: 'Mất kết nối',
    color: 'slate',
    dotClass: 'bg-slate-400',
    icon: WifiOff,
  },
  teacher_warning: {
    label: 'Cảnh báo từ giảng viên',
    color: 'indigo',
    dotClass: 'bg-indigo-600',
    icon: Megaphone,
  },
  time_extended: {
    label: 'Cộng thêm giờ thi',
    color: 'emerald',
    dotClass: 'bg-emerald-500',
    icon: Clock,
  },
  force_submitted: {
    label: 'Buộc nộp bài',
    color: 'rose',
    dotClass: 'bg-rose-600',
    icon: ShieldAlert,
  },
  attempt_reopened: {
    label: 'Khôi phục bài thi',
    color: 'cyan',
    dotClass: 'bg-cyan-500',
    icon: RotateCcw,
  },
};

const AUTO_SUBMIT_LABELS = {
  timeout: 'Hết giờ tự động thu bài',
  max_violations: 'Chạm ngưỡng vi phạm tự động thu bài',
  teacher_force_submit: 'Giảng viên buộc nộp bài',
};

export default function ViolationTimelineModal({
  isOpen,
  onClose,
  examId,
  attemptId,
  studentName,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !examId || !attemptId) return;
    setLoading(true);
    setError('');
    examApi
      .getAttemptViolations(examId, attemptId)
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Không thể tải nhật ký vi phạm'))
      .finally(() => setLoading(false));
  }, [isOpen, examId, attemptId]);

  const logs = data?.violationLogs || [];
  const maxViolations = data?.exam?.maxViolations ?? 3;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Nhật ký giám sát — ${data?.student?.fullName || studentName || 'Sinh viên'}`}
      maxWidth="max-w-xl"
    >
      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">
          Đang tải Violation Timeline...
        </div>
      ) : error ? (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs">
            <div>
              <p className="text-slate-500">Tổng lỗi vi phạm</p>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {data.violationCount} /{' '}
                {maxViolations === 0 ? '∞' : maxViolations}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Giờ cộng thêm</p>
              <p className="text-base font-bold text-emerald-700 mt-0.5">
                +{data.extendedMinutes || 0} phút
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-slate-500">Trạng thái thu bài</p>
              <p className="font-semibold text-slate-800 mt-1">
                {data.autoSubmitReason
                  ? AUTO_SUBMIT_LABELS[data.autoSubmitReason] || data.autoSubmitReason
                  : data.status === 'in_progress'
                  ? 'Đang làm bài'
                  : 'Sinh viên tự nộp'}
              </p>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Không có sự kiện vi phạm hoặc can thiệp nào được ghi nhận.
            </div>
          ) : (
            <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {logs.map((log, idx) => {
                const meta = LOG_META[log.type] || {
                  label: log.type,
                  color: 'slate',
                  dotClass: 'bg-slate-400',
                  icon: AlertTriangle,
                };
                const Icon = meta.icon;
                return (
                  <div key={idx} className="relative">
                    <span
                      className={`absolute -left-[20px] top-1.5 w-3 h-3 rounded-full ring-4 ring-white ${meta.dotClass}`}
                    />
                    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge color={meta.color}>
                          <Icon className="w-3 h-3" />
                          {meta.label}
                        </Badge>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {formatDateTime(log.timestamp || log.occurredAt)}
                        </span>
                      </div>
                      {log.message && (
                        <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                          {log.message}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
