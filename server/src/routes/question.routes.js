const express = require('express');
const questionController = require('../controllers/question.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(authenticate, authorize('teacher', 'admin'));

router.get('/', questionController.listQuestions);
router.get('/counts/:subjectId', questionController.getQuestionCounts);
router.post('/import', questionController.importQuestions);
router.post('/', questionController.createQuestion);
router.put('/:id', questionController.updateQuestion);
router.delete('/:id', questionController.deleteQuestion);

module.exports = router;
