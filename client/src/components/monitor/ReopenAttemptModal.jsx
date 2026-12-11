import { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import Modal from '../common/Modal';

export default function ReopenAttemptModal({
  isOpen,
  onClose,
  studentName = '',
  loading = false,
  onConfirm,
}) {
  const [extraMinutes, setExtraMinutes] = useState(10);
  const [resetViolations, setResetViolations] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setExtraMinutes(10);
      setResetViolations(true);
    }
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm?.({
      extraMinutes: Number(extraMinutes),
      resetViolations,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Khôi phục bài thi — ${studentName || 'Sinh viên'}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600 leading-relaxed">
          Mở lại chính lượt thi cũ (giữ nguyên bộ câu hỏi và toàn bộ đáp án đã lưu nháp của sinh
          viên) với thời gian làm bài mới tính từ thời điểm hiện tại.
        </p>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500">Chọn nhanh thời gian làm tiếp:</p>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setExtraMinutes(m)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  Number(extraMinutes) === m
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                +{m} phút
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Thời gian làm tiếp (1–180 phút)
          </label>
          <input
            type="number"
            required
            min={1}
            max={180}
            value={extraMinutes}
            onChange={(e) => setExtraMinutes(Number(e.target.value))}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer bg-slate-50 p-3 rounded-xl border border-slate-200">
          <input
            type="checkbox"
            checked={resetViolations}
            onChange={(e) => setResetViolations(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            <strong>Đặt lại bộ đếm vi phạm về 0</strong>
            <span className="block text-xs text-slate-500 mt-0.5">
              Khuyên bật nếu sinh viên bị khóa do chạm ngưỡng vi phạm (vẫn giữ lịch sử log cũ trong
              Timeline).
            </span>
          </span>
        </label>

        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
          >
            <RotateCcw className="w-4 h-4" />
            {loading ? 'Đang khôi phục...' : 'Khôi phục bài thi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
