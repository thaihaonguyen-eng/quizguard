import { AlertTriangle, X } from 'lucide-react';

export default function ViolationBanner({
  violationCount = 0,
  tabSwitchCount = 0,
  maxViolations = 3,
  visible = false,
  lastViolationMessage = '',
  onDismiss,
}) {
  const count = Math.max(violationCount, tabSwitchCount);
  if (!visible && count === 0) return null;

  const isUnlimited = maxViolations === 0;
  const isExceeded = !isUnlimited && count >= maxViolations;
  const isNearLimit = !isUnlimited && !isExceeded && count >= Math.max(1, maxViolations - 1);

  return (
    <div
      className={`rounded-xl border px-4 py-3 flex items-start justify-between gap-3 ${
        isExceeded || isNearLimit
          ? 'bg-rose-50 border-rose-300 text-rose-900'
          : 'bg-amber-50 border-amber-300 text-amber-900'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={`w-5 h-5 mt-0.5 shrink-0 ${
            isExceeded || isNearLimit ? 'text-rose-600' : 'text-amber-600'
          }`}
        />
        <div className="text-sm">
          <p className="font-semibold">
            {visible
              ? lastViolationMessage || 'Cảnh báo: Phát hiện hành vi rời khỏi khu vực làm bài!'
              : 'Nhật ký giám sát phòng thi'}
          </p>
          <p className="text-xs mt-0.5 opacity-90">
            Số lần vi phạm đã ghi nhận:{' '}
            <span className="font-bold">
              {isUnlimited ? `${count} (Không giới hạn)` : `${count} / ${maxViolations}`}
            </span>
            .{' '}
            {!isUnlimited &&
              'Khi đạt ngưỡng tối đa, hệ thống sẽ tự động khóa và thu bài thi của bạn.'}
          </p>
        </div>
      </div>
      {visible && onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
          aria-label="Ẩn thông báo"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
