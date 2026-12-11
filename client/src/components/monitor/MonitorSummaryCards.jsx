import { Users, Wifi, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function MonitorSummaryCards({ students = [], maxViolations = 3 }) {
  const total = students.length;
  const online = students.filter((s) => s.isOnline && s.status === 'in_progress').length;
  const submitted = students.filter((s) => s.status !== 'in_progress').length;
  const alerted =
    maxViolations === 0
      ? students.filter((s) => (s.violationCount ?? s.tabSwitchCount ?? 0) > 0).length
      : students.filter((s) => (s.violationCount ?? s.tabSwitchCount ?? 0) >= maxViolations).length;

  const cards = [
    {
      label: 'Tổng thí sinh vào phòng',
      value: total,
      icon: Users,
      iconBg: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20',
    },
    {
      label: 'Đang làm bài (Online)',
      value: online,
      icon: Wifi,
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/20',
    },
    {
      label: 'Đã nộp / Thu bài',
      value: submitted,
      icon: CheckCircle2,
      iconBg: 'bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-sm shadow-cyan-500/20',
    },
    {
      label:
        maxViolations === 0
          ? 'Có phát sinh vi phạm'
          : `Chạm ngưỡng vi phạm (>= ${maxViolations})`,
      value: alerted,
      icon: AlertTriangle,
      iconBg:
        alerted > 0
          ? 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm shadow-rose-500/25'
          : 'bg-slate-100 text-slate-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="card-qg p-4 hover:border-indigo-200 transition-colors flex items-center gap-4"
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{card.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
