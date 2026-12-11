const express = require('express');
const examController = require('../controllers/exam.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(authenticate, authorize('teacher', 'admin'));

router.get('/', examController.listExams);
router.post('/', examController.createExam);
router.get('/:id', examController.getExamById);
router.put('/:id', examController.updateExam);
router.patch('/:id/toggle', examController.toggleExamOpen);
router.delete('/:id', examController.deleteExam);
router.get('/:id/monitor', examController.getMonitorSnapshot);
router.get('/:id/results', examController.getExamResults);
router.get('/:id/analytics', examController.getExamResults);
router.get('/:id/attempts/:attemptId/violations', examController.getAttemptViolations);
router.post('/:id/attempts/:attemptId/reopen', examController.reopenAttempt);
router.delete('/:id/attempts/:attemptId/retake', examController.allowRetake);

module.exports = router;
