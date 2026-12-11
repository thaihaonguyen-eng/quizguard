const express = require('express');
const attemptController = require('../controllers/attempt.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(authenticate, authorize('student'));

router.post('/start', attemptController.startAttempt);
router.get('/my-history', attemptController.getMyHistory);
router.get('/:attemptId', attemptController.getAttemptById);
router.patch('/:attemptId/answer', attemptController.saveAnswer);
router.post('/:attemptId/submit', attemptController.submitAttempt);

module.exports = router;
