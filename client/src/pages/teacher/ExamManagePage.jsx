import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Copy,
  Check,
  Radio,
  BarChart3,
  Pencil,
  Trash2,
  Clock,
  Power,
} from 'lucide-react';
import { examApi } from '../../api/exam.api';
import { subjectApi } from '../../api/subject.api';
import { questionApi } from '../../api/question.api';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const makeEmptyForm = (defaultSubject = '') => ({
  title: '',
  subject: defaultSubject,
  durationMinutes: 15,
  questionConfig: { easy: 3, medium: 2, hard: 1 },
  passingScore: 5,
  maxViolations: 3,
  shuffleOptions: true,
  isOpen: true,
});

export default function ExamManagePage() {
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(makeEmptyForm());
  const [availableCounts, setAvailableCounts] = useState({ easy: 0, medium: 0, hard: 0 });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchExams = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [examData, subjectData] = await Promise.all([
        examApi.list(),
        subjectApi.list(),
      ]);
      setExams(examData);
      setSubjects(subjectData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  useEffect(() => {
    if (!modalOpen || !form.subject) return;
    questionApi
      .getCountsBySubject(form.subject)
      .then((data) => setAvailableCounts(data))
      .catch(() => setAvailableCounts({ easy: 0, medium: 0, hard: 0 }));
  }, [modalOpen, form.subject]);

  const handleCopyCode = async (exam) => {
    try {
      await navigator.clipboard.writeText(exam.roomCode);
      setCopiedId(exam._id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (_err) {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  const openCreateModal = () => {
    setEditing(null);
    setForm(makeEmptyForm(subjects[0]?._id || ''));
    setModalOpen(true);
  };

  const openEditModal = (exam) => {
    setEditing(exam);
    setForm({
      title: exam.title,
      subject: exam.subject?._id || exam.subject,
      durationMinutes: exam.durationMinutes,
      questionConfig: {
        easy: exam.questionConfig?.easy || 0,
        medium: exam.questionConfig?.medium || 0,
        hard: exam.questionConfig?.hard || 0,
      },
      passingScore: exam.passingScore ?? 5,
      maxViolations: exam.maxViolations ?? exam.maxTabSwitches ?? 3,
      shuffleOptions: exam.shuffleOptions !== false,
      isOpen: Boolean(exam.isOpen),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await examApi.update(editing._id, form);
      } else {
        await examApi.create(form);
      }
      setModalOpen(false);
      await fetchExams();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOpen = async (exam) => {
    setError('');
    try {
      await examApi.toggleOpen(exam._id);
      await fetchExams();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await examApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      await fetchExams();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Phòng thi &amp; Giám sát</h1>
          <p className="text-sm text-slate-500 mt-1">
            Tạo phòng thi, chia sẻ mã phòng cho sinh viên, giám sát trực tiếp và xem thống kê điểm
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={subjects.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Tạo phòng thi mới
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Đang tải danh sách phòng thi...
        </div>
      ) : exams.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Bạn chưa tạo phòng thi nào. Hãy bấm &ldquo;Tạo phòng thi mới&rdquo; để bắt đầu.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {exams.map((exam) => {
            const cfg = exam.questionConfig || { easy: 0, medium: 0, hard: 0 };
            const totalQ = (cfg.easy || 0) + (cfg.medium || 0) + (cfg.hard || 0);
            return (
              <div
                key={exam._id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge color="indigo">{exam.subject?.code || 'Môn học'}</Badge>
                        <Badge color={exam.isOpen ? 'emerald' : 'slate'}>
                          {exam.isOpen ? 'Đang mở' : 'Đang đóng'}
                        </Badge>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mt-2">{exam.title}</h3>
                      <p className="text-xs text-slate-500">{exam.subject?.name}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(exam)}
                      title="Sao chép mã phòng"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-mono text-sm font-bold hover:bg-slate-800 shrink-0"
                    >
                      {exam.roomCode}
                      {copiedId === exam._id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-300" />
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <p className="text-slate-500">Thời lượng</p>
                      <p className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        {exam.durationMinutes} phút
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <p className="text-slate-500">Số câu hỏi</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {totalQ} câu ({cfg.easy}D/{cfg.medium}TB/{cfg.hard}K)
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <p className="text-slate-500">Ngưỡng vi phạm</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {(exam.maxViolations ?? exam.maxTabSwitches ?? 3) === 0
                          ? 'Không giới hạn'
                          : `${exam.maxViolations ?? exam.maxTabSwitches ?? 3} lần`}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <p className="text-slate-500">Lượt thi</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {exam.attemptCount ?? 0} sinh viên
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/teacher/exams/${exam._id}/monitor`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      Giám sát trực tiếp
                    </Link>
                    <Link
                      to={`/teacher/exams/${exam._id}/results`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      Kết quả &amp; CSV
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleOpen(exam)}
                      title={exam.isOpen ? 'Đóng phòng thi' : 'Mở phòng thi'}
                      className={`p-2 rounded-lg transition-colors ${
                        exam.isOpen
                          ? 'text-emerald-600 hover:bg-emerald-50'
                          : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(exam)}
                      title="Cấu hình phòng thi"
                      className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exam)}
                      title="Xóa phòng thi"
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Cập nhật phòng thi' : 'Tạo phòng thi mới'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tên bài thi</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="VD: Kiểm tra giữa kỳ Lập trình Web"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Môn học</label>
              <select
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="" disabled>
                  Chọn môn học
                </option>
                {subjects.map((sub) => (
                  <option key={sub._id} value={sub._id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Thời lượng (phút)
              </label>
              <input
                type="number"
                required
                min={1}
                max={300}
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              Cấu hình số câu hỏi ngẫu nhiên theo mức độ
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'easy', label: 'Dễ' },
                { key: 'medium', label: 'Trung bình' },
                { key: 'hard', label: 'Khó' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {item.label}{' '}
                    <span className="text-slate-400">
                      (có {availableCounts[item.key] ?? 0})
                    </span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={availableCounts[item.key] ?? 999}
                    value={form.questionConfig[item.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        questionConfig: {
                          ...form.questionConfig,
                          [item.key]: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Điểm đạt (Thang 10)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.5}
                value={form.passingScore}
                onChange={(e) => setForm({ ...form, passingScore: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số lần vi phạm tối đa (0 = không giới hạn)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={form.maxViolations}
                onChange={(e) =>
                  setForm({ ...form, maxViolations: Math.max(0, Number(e.target.value)) })
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.shuffleOptions}
                onChange={(e) => setForm({ ...form, shuffleOptions: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              Trộn thứ tự đáp án A/B/C/D cho từng thí sinh
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isOpen}
                onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              Mở phòng thi ngay sau khi lưu
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo phòng thi'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xóa phòng thi"
        message={`Bạn có chắc muốn xóa phòng thi "${deleteTarget?.title}" (${deleteTarget?.roomCode})? Toàn bộ lịch sử bài thi của phòng này cũng sẽ bị xóa.`}
        confirmLabel="Xóa phòng thi"
      />
    </div>
  );
}
