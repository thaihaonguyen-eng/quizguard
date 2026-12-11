import { BarChart3 } from 'lucide-react';

const BUCKET_COLORS = {
  under_5: 'bg-gradient-to-t from-rose-500 to-rose-400',
  '5_to_6_5': 'bg-gradient-to-t from-amber-500 to-amber-400',
  '6_5_to_8': 'bg-gradient-to-t from-cyan-500 to-sky-400',
  '8_to_10': 'bg-gradient-to-t from-emerald-500 to-teal-400',
};

export default function ScoreDistributionChart({ distribution = [], passRate = 0 }) {
  const maxCount = Math.max(1, ...distribution.map((b) => b.count || 0));
  const totalStudents = distribution.reduce((acc, b) => acc + (b.count || 0), 0);

  const clampedRate = Math.max(0, Math.min(100, Number(passRate) || 0));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedRate / 100) * circumference;

  return (
    <div className="card-qg p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Phân bố phổ điểm
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Thống kê trên {totalStudents} bài đã hoàn thành
          </p>
        </div>

        {totalStudents > 0 && (
          <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={radius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <span className="absolute text-[10px] font-extrabold text-slate-800">
                {Math.round(clampedRate)}%
              </span>
            </div>
            <div className="text-xs">
              <p className="font-bold text-emerald-700">Tỷ lệ đạt</p>
              <p className="text-slate-400">Chuẩn đầu ra</p>
            </div>
          </div>
        )}
      </div>

      {totalStudents === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          Chưa có dữ liệu điểm đã nộp để vẽ biểu đồ.
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-3 sm:gap-5 items-end h-52 pt-6 pb-2 px-2 bg-slate-50/70 rounded-xl border border-slate-100">
          {distribution.map((bucket) => {
            const count = bucket.count || 0;
            const heightPct = count > 0 ? Math.max(10, Math.round((count / maxCount) * 100)) : 0;
            const barColor = BUCKET_COLORS[bucket.key] || 'bg-indigo-500';

            return (
              <div
                key={bucket.key}
                className="flex flex-col items-center h-full justify-end gap-1.5"
              >
                <span className="text-xs font-bold text-slate-700">
                  {count}{' '}
                  <span className="text-[11px] font-normal text-slate-400">
                    ({bucket.percentage}%)
                  </span>
                </span>
                <div className="w-full max-w-[56px] flex-1 flex items-end justify-center">
                  <div
                    className={`w-full rounded-t-lg shadow-sm transition-all duration-500 ${barColor} ${
                      count === 0 ? 'opacity-20 !h-1' : ''
                    }`}
                    style={count > 0 ? { height: `${heightPct}%` } : undefined}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-700 pt-1 border-t border-slate-200 w-full text-center">
                  {bucket.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
