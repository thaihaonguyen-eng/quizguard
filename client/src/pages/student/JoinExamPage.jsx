import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Clock,
  CheckSquare,
  AlertCircle,
  Maximize2,
  ArrowRight,
} from 'lucide-react';
import { attemptApi } from '../../api/attempt.api';
import QuizGuardLogo from '../../components/common/QuizGuardLogo';

export default function JoinExamPage() {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const attempt = await attemptApi.start(roomCode.trim().toUpperCase());
      if (attempt.status === 'in_progress') {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        navigate(`/student/attempts/${attempt._id}/take`);
      } else {
        navigate(`/student/attempts/${attempt._id}/result`);
      }
    } catch (err) {
      setError(err.message || 'Không thể vào phòng thi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-8 space-y-6">
      <div className="card-qg overflow-hidden">
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-violet-950 px-6 sm:px-8 py-6 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <QuizGuardLogo size="md" variant="dark" showWordmark={false} />
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                Tham gia phòng thi
              </h1>
              <p className="text-xs sm:text-sm text-indigo-200 mt-0.5">
                Nhập mã phòng do giảng viên cung cấp để bắt đầu hoặc khôi phục bài thi
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleStart} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Mã phòng thi
              </label>
              <input
                type="text"
                required
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="VD: QG-2025"
                className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 bg-slate-50/60 font-mono text-xl font-bold tracking-widest uppercase text-center text-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/15 focus:border-indigo-500 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !roomCode.trim()}
              className="w-full py-3 px-4 rounded-xl btn-qg-primary text-sm inline-flex items-center justify-center gap-2"
            >
              <span>
                {loading ? 'Đang chuẩn bị đề thi...' : 'Bắt đầu làm bài (Toàn màn hình)'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>

      <div className="card-qg p-6 space-y-3.5">
        <h2 className="text-sm font-bold text-slate-900">Quy định phòng thi trực tuyến</h2>
        <ul className="space-y-2.5 text-sm text-slate-600">
          <li className="flex items-start gap-2.5">
            <Maximize2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
            <span>
              Bài thi chạy ở chế độ <strong>Toàn màn hình (Fullscreen)</strong> và khóa chuột phải
              / sao chép nội dung. Thoát toàn màn hình sẽ bị tính 1 lần vi phạm.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-violet-600 mt-0.5 shrink-0" />
            <span>
              Thời gian làm bài đồng bộ theo giờ máy chủ. Giảng viên có thể gửi cảnh báo, cộng
              thêm giờ hoặc thu bài trực tiếp khi cần thiết.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              Mỗi đáp án được lưu nháp tự động và thứ tự đáp án A/B/C/D giữ nguyên khi F5 khôi
              phục bài thi.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <span>
              Nếu chạm ngưỡng vi phạm tối đa của phòng thi, hệ thống sẽ tự động khóa và nộp bài
              ngay lập tức.
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
