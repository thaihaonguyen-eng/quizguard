import { formatDateTime } from './formatTime.js';

const STATUS_LABELS = {
  in_progress: 'Đang thi',
  submitted: 'Đã nộp',
  expired: 'Hết giờ',
};

/**
 * Escape a single CSV cell according to RFC 4180.
 */
export function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Build CSV string with UTF-8 BOM so Microsoft Excel renders Vietnamese text accurately.
 */
export function buildExamResultsCsv(exam, attempts = []) {
  const headers = [
    'STT',
    'Họ và tên',
    'Email',
    'Mã phòng thi',
    'Tên bài thi',
    'Trạng thái',
    'Số câu đúng',
    'Tổng số câu',
    'Điểm (Thang 10)',
    'Kết quả',
    'Số lần chuyển tab',
    'Thời gian bắt đầu',
    'Thời gian nộp bài',
  ];

  const rows = attempts.map((att, index) => {
    const resultText =
      att.status === 'in_progress'
        ? 'Chưa hoàn thành'
        : att.passed
        ? 'Đạt'
        : 'Chưa đạt';

    return [
      index + 1,
      att.student?.fullName || 'N/A',
      att.student?.email || 'N/A',
      exam?.roomCode || '',
      exam?.title || '',
      STATUS_LABELS[att.status] || att.status,
      att.correctCount ?? 0,
      att.totalQuestions ?? 0,
      att.score !== null && att.score !== undefined ? att.score : '',
      resultText,
      att.tabSwitchCount ?? 0,
      formatDateTime(att.startedAt),
      formatDateTime(att.submittedAt),
    ].map(escapeCsvCell);
  });

  const lines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))];
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * Trigger browser file download for exam results CSV using pure JavaScript.
 */
export function exportExamResultsToCsv(exam, attempts = []) {
  const csvContent = buildExamResultsCsv(exam, attempts);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const safeCode = (exam?.roomCode || 'exam').replace(/[^a-zA-Z0-9_-]/g, '');
  link.href = url;
  link.setAttribute('download', `ket-qua-${safeCode}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
