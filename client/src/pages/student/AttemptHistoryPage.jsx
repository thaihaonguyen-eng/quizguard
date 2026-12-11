import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, ArrowRight, PlayCircle } from 'lucide-react';
import { attemptApi } from '../../api/attempt.api';
import Badge from '../../components/common/Badge';
import { formatDateTime } from '../../utils/formatTime';

export default function AttemptHistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    attemptApi
      .getMyHistory()
      .then((data) => setHistory(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <History className="w-6 h-6 text-indigo-600" />
            Lịch sử các bài đã thi
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Xem lại điểm số, chi tiết đáp án hoặc tiếp tục bài thi đang dang dở
          </p>
        </div>
        <Link
          to="/student/join"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
        >
          Vào phòng thi mới
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải lịch sử thi...</div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Bạn chưa tham gia kỳ thi nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Bài thi</th>
                  <th className="px-4 py-3 text-left font-semibold">Mã phòng</th>
                  <th className="px-4 py-3 text-left font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 text-left font-semibold">Điểm</th>
                  <th className="px-4 py-3 text-left font-semibold">Thời gian</th>
                  <th className="px-4 py-3 text-right font-semibold">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {item.exam?.title || 'Phòng thi'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.exam?.subject?.code} — {item.exam?.subject?.name}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-700">
                      {item.exam?.roomCode || '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      {item.status === 'in_progress' ? (
                        <Badge color="indigo">Đang làm bài</Badge>
                      ) : item.passed ? (
                        <Badge color="emerald">Đạt</Badge>
                      ) : (
                        <Badge color="rose">Chưa đạt</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {item.score !== null && item.score !== undefined
                        ? `${item.score} / 10`
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(item.submittedAt || item.startedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {item.status === 'in_progress' ? (
                        <Link
                          to={`/student/attempts/${item._id}/take`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          <PlayCircle className="w-4 h-4" />
                          Tiếp tục làm bài
                        </Link>
                      ) : (
                        <Link
                          to={`/student/attempts/${item._id}/result`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-indigo-600"
                        >
                          Xem chi tiết
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
