const examService = require('../services/exam.service');
const asyncHandler = require('../utils/asyncHandler');

const listExams = asyncHandler(async (req, res) => {
  const exams = await examService.listExams(req.user);
  res.json({ success: true, data: exams });
});

const getExamById = asyncHandler(async (req, res) => {
  const exam = await examService.getExamById(req.params.id, req.user);
  res.json({ success: true, data: exam });
});

const createExam = asyncHandler(async (req, res) => {
  const exam = await examService.createExam(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Tạo phòng thi thành công',
    data: exam,
  });
});

const updateExam = asyncHandler(async (req, res) => {
  const exam = await examService.updateExam(req.params.id, req.body, req.user);
  res.json({
    success: true,
    message: 'Cập nhật phòng thi thành công',
    data: exam,
  });
});

const toggleExamOpen = asyncHandler(async (req, res) => {
  const exam = await examService.toggleExamOpen(req.params.id, req.user);
  res.json({
    success: true,
    message: exam.isOpen ? 'Đã mở phòng thi' : 'Đã đóng phòng thi',
    data: exam,
  });
});

const deleteExam = asyncHandler(async (req, res) => {
  const result = await examService.deleteExam(req.params.id, req.user);
  res.json({
    success: true,
    message: 'Xóa phòng thi thành công',
    data: result,
  });
});

const getMonitorSnapshot = asyncHandler(async (req, res) => {
  const snapshot = await examService.getExamMonitorSnapshot(req.params.id, req.user);
  res.json({ success: true, data: snapshot });
});

const getExamResults = asyncHandler(async (req, res) => {
  const results = await examService.getExamResults(req.params.id, req.user);
  res.json({ success: true, data: results });
});

const getAttemptViolations = asyncHandler(async (req, res) => {
  const timeline = await examService.getAttemptViolationTimeline(
    req.params.id,
    req.params.attemptId,
    req.user
  );
  res.json({ success: true, data: timeline });
});

const reopenAttempt = asyncHandler(async (req, res) => {
  const result = await examService.reopenAttempt(
    req.params.id,
    req.params.attemptId,
    req.body,
    req.user
  );
  res.json({
    success: true,
    message: 'Khôi phục bài thi cho sinh viên thành công',
    data: result,
  });
});

const allowRetake = asyncHandler(async (req, res) => {
  const result = await examService.allowRetakeAttempt(
    req.params.id,
    req.params.attemptId,
    req.user
  );
  res.json({
    success: true,
    message: 'Đã đặt lại lượt thi để sinh viên có thể thi lại từ đầu',
    data: result,
  });
});

module.exports = {
  listExams,
  getExamById,
  createExam,
  updateExam,
  toggleExamOpen,
  deleteExam,
  getMonitorSnapshot,
  getExamResults,
  getAttemptViolations,
  reopenAttempt,
  allowRetake,
};
