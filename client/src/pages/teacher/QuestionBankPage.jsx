import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, CheckCircle2, Upload } from 'lucide-react';
import { questionApi } from '../../api/question.api';
import { subjectApi } from '../../api/subject.api';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ImportQuestionsModal from '../../components/teacher/ImportQuestionsModal';

const DIFFICULTY_META = {
  easy: { label: 'Dễ', color: 'emerald' },
  medium: { label: 'Trung bình', color: 'amber' },
  hard: { label: 'Khó', color: 'rose' },
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const makeEmptyForm = (defaultSubject = '') => ({
  subject: defaultSubject,
  content: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  difficulty: 'easy',
  explanation: '',
});

export default function QuestionBankPage() {
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [subjectFilter, setSubjectFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(makeEmptyForm());
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    subjectApi
      .list()
      .then((data) => {
        setSubjects(data);
      })
      .catch((err) => setError(err.message));
  }, []);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listData, countsData] = await Promise.all([
        questionApi.list({
          subject: subjectFilter || undefined,
          difficulty: difficultyFilter || undefined,
          search: search.trim() || undefined,
        }),
        subjectFilter
          ? questionApi.getCountsBySubject(subjectFilter)
          : Promise.resolve(null),
      ]);
      setQuestions(listData);
      setCounts(countsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, difficultyFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchQuestions, 200);
    return () => clearTimeout(timer);
  }, [fetchQuestions]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(makeEmptyForm(subjectFilter || subjects[0]?._id || ''));
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditing(q);
    setForm({
      subject: q.subject?._id || q.subject,
      content: q.content,
      options: [...q.options],
      correctAnswer: q.correctAnswer,
      difficulty: q.difficulty,
      explanation: q.explanation || '',
    });
    setModalOpen(true);
  };

  const handleOptionChange = (idx, value) => {
    const next = [...form.options];
    next[idx] = value;
    setForm({ ...form, options: next });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await questionApi.update(editing._id, form);
      } else {
        await questionApi.create(form);
      }
      setModalOpen(false);
      await fetchQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await questionApi.remove(deleteTarget._id);
      setDeleteTarget(null);
      await fetchQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const summaryCounts = counts || {
    total: questions.length,
    easy: questions.filter((q) => q.difficulty === 'easy').length,
    medium: questions.filter((q) => q.difficulty === 'medium').length,
    hard: questions.filter((q) => q.difficulty === 'hard').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ngân hàng câu hỏi</h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý câu hỏi trắc nghiệm theo môn học và phân loại mức độ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            disabled={subjects.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-indigo-600" />
            Import CSV / JSON
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            disabled={subjects.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Thêm câu hỏi
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm nội dung câu hỏi..."
              className="w-full pl-10 pr-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả môn học</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả mức độ</option>
            <option value="easy">Dễ</option>
            <option value="medium">Trung bình</option>
            <option value="hard">Khó</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <Badge color="indigo">Tổng: {summaryCounts.total} câu</Badge>
          <Badge color="emerald">Dễ: {summaryCounts.easy}</Badge>
          <Badge color="amber">Trung bình: {summaryCounts.medium}</Badge>
          <Badge color="rose">Khó: {summaryCounts.hard}</Badge>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Đang tải ngân hàng câu hỏi...
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Không tìm thấy câu hỏi nào phù hợp với bộ lọc.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, index) => {
            const diff = DIFFICULTY_META[q.difficulty] || { label: q.difficulty, color: 'slate' };
            return (
              <div
                key={q._id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">#{index + 1}</span>
                    <Badge color="indigo">{q.subject?.code || 'Môn học'}</Badge>
                    <Badge color={diff.color}>{diff.label}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(q)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                      title="Sửa câu hỏi"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(q)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      title="Xóa câu hỏi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                  {q.content}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, idx) => {
                    const isCorrect = idx === q.correctAnswer;
                    return (
                      <div
                        key={idx}
                        className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                          isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span>
                          <strong className="mr-1.5">{OPTION_LETTERS[idx]}.</strong>
                          {opt}
                        </span>
                        {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                    <span className="font-semibold text-slate-700">Giải thích:</span>{' '}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Cập nhật câu hỏi' : 'Thêm câu hỏi mới'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Mức độ</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nội dung câu hỏi
            </label>
            <textarea
              required
              rows={3}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Nhập câu hỏi trắc nghiệm..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-sm font-medium text-slate-700">
              4 phương án trả lời (chọn đáp án đúng)
            </label>
            {form.options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="correctAnswer"
                  checked={Number(form.correctAnswer) === idx}
                  onChange={() => setForm({ ...form, correctAnswer: idx })}
                  className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="w-6 text-xs font-bold text-slate-500">
                  {OPTION_LETTERS[idx]}.
                </span>
                <input
                  type="text"
                  required
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Phương án ${OPTION_LETTERS[idx]}`}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Giải thích đáp án (tùy chọn)
            </label>
            <textarea
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              placeholder="Hiển thị cho sinh viên sau khi nộp bài..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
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
              {saving ? 'Đang lưu...' : 'Lưu câu hỏi'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xóa câu hỏi"
        message="Bạn có chắc chắn muốn xóa câu hỏi này khỏi ngân hàng?"
        confirmLabel="Xóa câu hỏi"
      />

      <ImportQuestionsModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        subjects={subjects}
        defaultSubjectId={subjectFilter}
        onSuccess={fetchQuestions}
      />
    </div>
  );
}
