const questionService = require('../services/question.service');
const asyncHandler = require('../utils/asyncHandler');

const listQuestions = asyncHandler(async (req, res) => {
  const questions = await questionService.listQuestions(req.query);
  res.json({ success: true, data: questions });
});

const getQuestionCounts = asyncHandler(async (req, res) => {
  const counts = await questionService.getQuestionCountsBySubject(req.params.subjectId);
  res.json({ success: true, data: counts });
});

const createQuestion = asyncHandler(async (req, res) => {
  const question = await questionService.createQuestion(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Tạo câu hỏi thành công',
    data: question,
  });
});

const updateQuestion = asyncHandler(async (req, res) => {
  const question = await questionService.updateQuestion(req.params.id, req.body, req.user);
  res.json({
    success: true,
    message: 'Cập nhật câu hỏi thành công',
    data: question,
  });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const result = await questionService.deleteQuestion(req.params.id, req.user);
  res.json({
    success: true,
    message: 'Xóa câu hỏi thành công',
    data: result,
  });
});

const importQuestions = asyncHandler(async (req, res) => {
  const report = await questionService.importQuestions(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: `Đã import ${report.insertedCount}/${report.totalRows} câu hỏi`,
    data: report,
  });
});

module.exports = {
  listQuestions,
  getQuestionCounts,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestions,
};
