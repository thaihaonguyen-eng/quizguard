const attemptService = require('../services/attempt.service');
const asyncHandler = require('../utils/asyncHandler');

const startAttempt = asyncHandler(async (req, res) => {
  const attempt = await attemptService.startOrResumeAttempt(req.body.roomCode, req.user._id);
  res.json({
    success: true,
    data: attempt,
  });
});

const getMyHistory = asyncHandler(async (req, res) => {
  const history = await attemptService.getStudentHistory(req.user._id);
  res.json({
    success: true,
    data: history,
  });
});

const getAttemptById = asyncHandler(async (req, res) => {
  const attempt = await attemptService.getAttemptById(req.params.attemptId, req.user._id);
  res.json({
    success: true,
    data: attempt,
  });
});

const saveAnswer = asyncHandler(async (req, res) => {
  const result = await attemptService.saveAnswer(
    req.params.attemptId,
    req.user._id,
    req.body
  );
  res.json({
    success: true,
    data: result,
  });
});

const submitAttempt = asyncHandler(async (req, res) => {
  const result = await attemptService.submitAttempt(req.params.attemptId, req.user._id);
  res.json({
    success: true,
    message: 'Nộp bài thành công',
    data: result,
  });
});

module.exports = {
  startAttempt,
  getMyHistory,
  getAttemptById,
  saveAnswer,
  submitAttempt,
};
