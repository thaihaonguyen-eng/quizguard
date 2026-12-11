const Subject = require('../models/Subject');
const Question = require('../models/Question');
const Exam = require('../models/Exam');
const AppError = require('../utils/AppError');

async function listSubjects() {
  const [subjects, questionCounts] = await Promise.all([
    Subject.find().populate('createdBy', 'fullName email').sort({ code: 1 }).lean(),
    Question.aggregate([
      { $group: { _id: '$subject', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(questionCounts.map((item) => [String(item._id), item.count]));

  return subjects.map((subject) => ({
    ...subject,
    questionCount: countMap.get(String(subject._id)) || 0,
  }));
}

async function createSubject({ code, name, description }, userId) {
  if (!code || !name) {
    throw new AppError('Mã môn học và tên môn học là bắt buộc', 400);
  }

  const normalizedCode = String(code).toUpperCase().trim();
  const existing = await Subject.findOne({ code: normalizedCode });
  if (existing) {
    throw new AppError(`Mã môn học '${normalizedCode}' đã tồn tại`, 409);
  }

  const subject = await Subject.create({
    code: normalizedCode,
    name: String(name).trim(),
    description: description ? String(description).trim() : '',
    createdBy: userId,
  });

  return subject;
}

async function updateSubject(id, { code, name, description }) {
  const subject = await Subject.findById(id);
  if (!subject) {
    throw new AppError('Không tìm thấy môn học', 404);
  }

  if (code !== undefined) {
    const normalizedCode = String(code).toUpperCase().trim();
    if (normalizedCode !== subject.code) {
      const existing = await Subject.findOne({ code: normalizedCode, _id: { $ne: id } });
      if (existing) {
        throw new AppError(`Mã môn học '${normalizedCode}' đã tồn tại`, 409);
      }
      subject.code = normalizedCode;
    }
  }
  if (name !== undefined) {
    subject.name = String(name).trim();
  }
  if (description !== undefined) {
    subject.description = String(description).trim();
  }

  await subject.save();
  return subject;
}

async function deleteSubject(id) {
  const subject = await Subject.findById(id);
  if (!subject) {
    throw new AppError('Không tìm thấy môn học', 404);
  }

  const [hasQuestions, hasExams] = await Promise.all([
    Question.exists({ subject: id }),
    Exam.exists({ subject: id }),
  ]);

  if (hasQuestions || hasExams) {
    throw new AppError(
      'Không thể xóa môn học vì đang có câu hỏi hoặc phòng thi liên kết',
      409
    );
  }

  await subject.deleteOne();
  return { deletedId: id };
}

module.exports = {
  listSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
};
