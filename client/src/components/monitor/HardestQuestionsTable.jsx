import { AlertCircle } from 'lucide-react';
import Badge from '../common/Badge';

const DIFF_META = {
  easy: { label: 'Dễ', color: 'emerald' },
  medium: { label: 'Trung bình', color: 'amber' },
  hard: { label: 'Khó', color: 'rose' },
};

export default function HardestQuestionsTable({ questions = [] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500" />
          Top 5 câu hỏi có tỷ lệ làm sai cao nhất
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Giúp giảng viên đánh giá độ khó và chất lượng câu hỏi trong đề thi
        </p>
      </div>

      {questions.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          Chưa có dữ liệu trả lời để phân tích.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => {
            const diff = DIFF_META[q.difficulty] || { label: q.difficulty, color: 'slate' };
            return (
              <div
                key={q.questionId || idx}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <Badge color={diff.color}>{diff.label}</Badge>
                  </div>
                  <span className="text-xs font-bold text-rose-600 shrink-0">
                    Sai {q.wrongRate}% ({q.wrongCount}/{q.totalAttempts} lượt)
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed line-clamp-2">
                  {q.content}
                </p>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full"
                    style={{ width: `${Math.min(100, q.wrongRate)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
