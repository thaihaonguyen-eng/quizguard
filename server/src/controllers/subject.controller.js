const subjectService = require('../services/subject.service');
const asyncHandler = require('../utils/asyncHandler');

const listSubjects = asyncHandler(async (_req, res) => {
  const subjects = await subjectService.listSubjects();
  res.json({ success: true, data: subjects });
});

const createSubject = asyncHandler(async (req, res) => {
  const subject = await subjectService.createSubject(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Tạo môn học thành công',
    data: subject,
  });
});

const updateSubject = asyncHandler(async (req, res) => {
  const subject = await subjectService.updateSubject(req.params.id, req.body);
  res.json({
    success: true,
    message: 'Cập nhật môn học thành công',
    data: subject,
  });
});

const deleteSubject = asyncHandler(async (req, res) => {
  const result = await subjectService.deleteSubject(req.params.id);
  res.json({
    success: true,
    message: 'Xóa môn học thành công',
    data: result,
  });
});

module.exports = { listSubjects, createSubject, updateSubject, deleteSubject };
