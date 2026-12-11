import { useState } from 'react';
import { Upload, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { questionApi } from '../../api/question.api';
import Modal from '../common/Modal';

const SAMPLE_JSON = [
  {
    content: 'Trong JavaScript, từ khóa nào khai báo biến không thể gán lại giá trị tham chiếu?',
    options: ['var', 'let', 'const', 'function'],
    correctAnswer: 2,
    difficulty: 'easy',
    explanation: 'const không cho phép reassign sau khi khởi tạo.',
  },
  {
    content: 'HTTP Status Code nào biểu thị tài nguyên không được tìm thấy?',
    options: ['200', '401', '403', '404'],
    correctAnswer: 3,
    difficulty: 'easy',
    explanation: '404 Not Found.',
  },
];

const SAMPLE_CSV =
  '\uFEFFcontent,optionA,optionB,optionC,optionD,correctAnswer,difficulty,explanation\r\n' +
  '"Trong SQL, câu lệnh nào dùng để truy vấn dữ liệu?",INSERT,SELECT,UPDATE,DELETE,B,easy,"SELECT dùng để lấy dữ liệu từ bảng"\r\n' +
  '"Cổng mặc định của giao thức HTTPS là bao nhiêu?",22,80,443,3306,C,medium,"HTTPS sử dụng cổng 443"\r\n';

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ImportQuestionsModal({
  isOpen,
  onClose,
  subjects = [],
  defaultSubjectId = '',
  onSuccess,
}) {
  const [subject, setSubject] = useState(defaultSubjectId || subjects[0]?._id || '');
  const [format, setFormat] = useState('csv');
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  const activeSubject = subject || defaultSubjectId || subjects[0]?._id || '';

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setReport(null);

    const ext = file.name.toLowerCase();
    if (ext.endsWith('.json')) {
      setFormat('json');
    } else if (ext.endsWith('.csv')) {
      setFormat('csv');
    }

    const text = await file.text();
    setRawText(text);
  };

  const handleImport = async (e) => {
    e.preventDefault();
    setError('');
    setReport(null);

    if (!rawText.trim()) {
      setError('Vui lòng chọn file hoặc dán nội dung câu hỏi để import');
      return;
    }

    setImporting(true);
    try {
      let payload;
      if (format === 'json') {
        let parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (_err) {
          throw new Error('Nội dung JSON không đúng cú pháp');
        }
        const questions = Array.isArray(parsed) ? parsed : parsed?.questions;
        if (!Array.isArray(questions)) {
          throw new Error('File JSON phải là một mảng câu hỏi [...]');
        }
        payload = {
          subject: activeSubject || undefined,
          format: 'json',
          questions,
        };
      } else {
        payload = {
          subject: activeSubject || undefined,
          format: 'csv',
          csvText: rawText,
        };
      }

      const result = await questionApi.importQuestions(payload);
      setReport(result);
      if (result.insertedCount > 0 && typeof onSuccess === 'function') {
        onSuccess();
      }
    } catch (err) {
      setError(err.message || 'Import câu hỏi thất bại');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Import câu hỏi hàng loạt (CSV / JSON)"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleImport} className="space-y-4">
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-600">
            Tải file mẫu để xem đúng định dạng cột trước khi nhập hàng loạt:
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                triggerDownload(SAMPLE_CSV, 'mau-cau-hoi.csv', 'text/csv;charset=utf-8;')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              Tải mẫu CSV
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  JSON.stringify(SAMPLE_JSON, null, 2),
                  'mau-cau-hoi.json',
                  'application/json;charset=utf-8;'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              Tải mẫu JSON
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Môn học mặc định
            </label>
            <select
              value={activeSubject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Định dạng</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'csv', label: 'CSV' },
                { value: 'json', label: 'JSON' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormat(opt.value)}
                  className={`py-2 rounded-lg border text-sm font-semibold ${
                    format === opt.value
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Chọn file (.csv / .json) hoặc dán dữ liệu trực tiếp
          </label>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFilePick}
            className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 mb-2"
          />
          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              format === 'csv'
                ? 'content,optionA,optionB,optionC,optionD,correctAnswer,difficulty,explanation'
                : '[{"content": "...", "options": ["A","B","C","D"], "correctAnswer": 0, "difficulty": "easy"}]'
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {report && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-4 font-semibold">
              <span className="text-slate-700">Tổng dòng: {report.totalRows}</span>
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Thành công: {report.insertedCount}
              </span>
              <span className="text-rose-600 flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" /> Lỗi: {report.failedCount}
              </span>
            </div>
            {report.errors?.length > 0 && (
              <ul className="max-h-32 overflow-y-auto space-y-1 pt-2 border-t border-slate-200 text-rose-700">
                {report.errors.map((err, i) => (
                  <li key={i}>
                    Dòng {err.row}: {err.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={importing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {importing ? 'Đang import...' : 'Bắt đầu Import'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
