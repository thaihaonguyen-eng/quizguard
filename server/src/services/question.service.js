const mongoose = require('mongoose');
const Question = require('../models/Question');
const Subject = require('../models/Subject');
const AppError = require('../utils/AppError');
const { parseCsvText } = require('../utils/csvParser');

async function listQuestions({ subject, difficulty, search } = {}) {
  const filter = {};
  if (subject) {
    if (!mongoose.Types.ObjectId.isValid(subject)) {
      throw new AppError('ID môn học không hợp lệ', 400);
    }
    filter.subject = subject;
  }
  if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
    filter.difficulty = difficulty;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.content = regex;
  }

  return Question.find(filter)
    .populate('subject', 'code name')
    .populate('createdBy', 'fullName email')
    .sort({ createdAt: -1 });
}

async function getQuestionCountsBySubject(subjectId) {
  if (!mongoose.Types.ObjectId.isValid(subjectId)) {
    throw new AppError('ID môn học không hợp lệ', 400);
  }

  const rows = await Question.aggregate([
    { $match: { subject: new mongoose.Types.ObjectId(subjectId) } },
    { $group: { _id: '$difficulty', count: { $sum: 1 } } },
  ]);

  const counts = { easy: 0, medium: 0, hard: 0, total: 0 };
  for (const row of rows) {
    if (row._id in counts) {
      counts[row._id] = row.count;
      counts.total += row.count;
    }
  }
  return counts;
}

async function createQuestion(payload, userId) {
  const { subject, content, options, correctAnswer, difficulty, explanation } = payload;

  const subjectExists = await Subject.exists({ _id: subject });
  if (!subjectExists) {
    throw new AppError('Môn học không tồn tại', 404);
  }

  const question = await Question.create({
    subject,
    content,
    options: Array.isArray(options) ? options.map((opt) => String(opt).trim()) : options,
    correctAnswer: Number(correctAnswer),
    difficulty,
    explanation: explanation ? String(explanation).trim() : '',
    createdBy: userId,
  });

  return question.populate('subject', 'code name');
}

async function updateQuestion(id, payload, user) {
  const question = await Question.findById(id);
  if (!question) {
    throw new AppError('Không tìm thấy câu hỏi', 404);
  }

  if (user.role !== 'admin' && question.createdBy.toString() !== user._id.toString()) {
    throw new AppError('Bạn chỉ có thể chỉnh sửa câu hỏi do mình tạo', 403);
  }

  if (payload.subject !== undefined) {
    const subjectExists = await Subject.exists({ _id: payload.subject });
    if (!subjectExists) {
      throw new AppError('Môn học không tồn tại', 404);
    }
    question.subject = payload.subject;
  }
  if (payload.content !== undefined) question.content = payload.content;
  if (payload.options !== undefined) {
    question.options = Array.isArray(payload.options)
      ? payload.options.map((opt) => String(opt).trim())
      : payload.options;
  }
  if (payload.correctAnswer !== undefined) {
    question.correctAnswer = Number(payload.correctAnswer);
  }
  if (payload.difficulty !== undefined) question.difficulty = payload.difficulty;
  if (payload.explanation !== undefined) {
    question.explanation = String(payload.explanation).trim();
  }

  await question.save();
  return question.populate('subject', 'code name');
}

async function deleteQuestion(id, user) {
  const question = await Question.findById(id);
  if (!question) {
    throw new AppError('Không tìm thấy câu hỏi', 404);
  }

  if (user.role !== 'admin' && question.createdBy.toString() !== user._id.toString()) {
    throw new AppError('Bạn chỉ có thể xóa câu hỏi do mình tạo', 403);
  }

  await question.deleteOne();
  return { deletedId: id };
}

function normalizeDifficulty(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'easy' || val === 'dễ' || val === 'de') return 'easy';
  if (val === 'medium' || val === 'trung bình' || val === 'trung binh' || val === 'tb') {
    return 'medium';
  }
  if (val === 'hard' || val === 'khó' || val === 'kho') return 'hard';
  return null;
}

function normalizeCorrectAnswer(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return null;
  const str = String(raw).trim().toUpperCase();
  const letterMap = { A: 0, B: 1, C: 2, D: 3 };
  if (str in letterMap) return letterMap[str];
  const num = Number(str);
  if (Number.isInteger(num) && num >= 0 && num <= 3) return num;
  return null;
}

/**
 * Bulk validate and insert questions from JSON array or CSV text.
 */
async function importQuestions(payload, userId) {
  const { subject: defaultSubjectId, format, csvText, questions } = payload || {};

  let rawRows = [];
  if (format === 'csv' || (!Array.isArray(questions) && typeof csvText === 'string')) {
    if (!csvText || !csvText.trim()) {
      throw new AppError('Nội dung file CSV trống', 400);
    }
    rawRows = parseCsvText(csvText);
  } else if (Array.isArray(questions)) {
    rawRows = questions;
  } else {
    throw new AppError('Vui lòng cung cấp danh sách câu hỏi JSON hoặc nội dung CSV hợp lệ', 400);
  }

  if (rawRows.length === 0) {
    throw new AppError('Không tìm thấy dữ liệu câu hỏi nào để import', 400);
  }

  const allSubjects = await Subject.find().select('_id code').lean();
  const subjectById = new Map(allSubjects.map((s) => [String(s._id), s._id]));
  const subjectByCode = new Map(
    allSubjects.map((s) => [String(s.code).toUpperCase(), s._id])
  );

  if (defaultSubjectId && !subjectById.has(String(defaultSubjectId))) {
    throw new AppError('Môn học mặc định không tồn tại', 404);
  }

  const validDocs = [];
  const errors = [];

  rawRows.forEach((row, index) => {
    const rowNumber = index + 1;

    let resolvedSubjectId = null;
    if (row.subjectCode && String(row.subjectCode).trim()) {
      const codeKey = String(row.subjectCode).trim().toUpperCase();
      resolvedSubjectId = subjectByCode.get(codeKey) || null;
      if (!resolvedSubjectId) {
        errors.push({ row: rowNumber, reason: `Không tìm thấy mã môn học '${codeKey}'` });
        return;
      }
    } else if (row.subject && subjectById.has(String(row.subject))) {
      resolvedSubjectId = subjectById.get(String(row.subject));
    } else if (defaultSubjectId) {
      resolvedSubjectId = subjectById.get(String(defaultSubjectId));
    }

    if (!resolvedSubjectId) {
      errors.push({ row: rowNumber, reason: 'Thiếu môn học hợp lệ' });
      return;
    }

    const content = String(row.content || '').trim();
    if (!content) {
      errors.push({ row: rowNumber, reason: 'Thiếu nội dung câu hỏi' });
      return;
    }

    const rawOptions = Array.isArray(row.options)
      ? row.options
      : [row.optionA, row.optionB, row.optionC, row.optionD];
    const options = rawOptions.map((opt) => (opt === undefined || opt === null ? '' : String(opt).trim()));

    if (options.length !== 4 || options.some((opt) => opt.length === 0)) {
      errors.push({
        row: rowNumber,
        reason: 'Phải có đủ 4 phương án A, B, C, D không được để trống',
      });
      return;
    }

    const correctAnswer = normalizeCorrectAnswer(row.correctAnswer);
    if (correctAnswer === null) {
      errors.push({
        row: rowNumber,
        reason: 'Đáp án đúng phải là 0–3 hoặc A–D',
      });
      return;
    }

    const difficulty = normalizeDifficulty(row.difficulty);
    if (!difficulty) {
      errors.push({
        row: rowNumber,
        reason: 'Mức độ phải là easy/medium/hard (hoặc Dễ/Trung bình/Khó)',
      });
      return;
    }

    validDocs.push({
      subject: resolvedSubjectId,
      content,
      options,
      correctAnswer,
      difficulty,
      explanation: row.explanation ? String(row.explanation).trim() : '',
      createdBy: userId,
    });
  });

  let insertedCount = 0;
  if (validDocs.length > 0) {
    const inserted = await Question.insertMany(validDocs, { ordered: true });
    insertedCount = inserted.length;
  }

  return {
    totalRows: rawRows.length,
    insertedCount,
    failedCount: errors.length,
    errors,
  };
}

module.exports = {
  listQuestions,
  getQuestionCountsBySubject,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestions,
};
