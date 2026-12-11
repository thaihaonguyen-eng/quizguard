export default function QuestionNavigator({
  questions = [],
  currentIndex = 0,
  onSelect,
}) {
  const answeredCount = questions.filter(
    (q) => q.selectedOption !== null && q.selectedOption !== undefined
  ).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-900">Bảng câu hỏi</h3>
        <span className="text-xs font-medium text-slate-500">
          Đã làm {answeredCount}/{questions.length}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, idx) => {
          const isActive = idx === currentIndex;
          const isAnswered = q.selectedOption !== null && q.selectedOption !== undefined;

          let btnClass =
            'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
          if (isActive) {
            btnClass =
              'bg-indigo-600 text-white border-indigo-600 ring-2 ring-indigo-200';
          } else if (isAnswered) {
            btnClass =
              'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100';
          }

          return (
            <button
              key={q.questionId || idx}
              type="button"
              onClick={() => onSelect(idx)}
              className={`h-9 rounded-lg border text-xs font-semibold transition-all ${btnClass}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-indigo-600 inline-block" />
          Đang xem
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
          Đã chọn
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />
          Chưa làm
        </div>
      </div>
    </div>
  );
}
