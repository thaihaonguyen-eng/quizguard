const express = require('express');
const subjectController = require('../controllers/subject.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize('admin', 'teacher', 'student'), subjectController.listSubjects);
router.post('/', authorize('admin'), subjectController.createSubject);
router.put('/:id', authorize('admin'), subjectController.updateSubject);
router.delete('/:id', authorize('admin'), subjectController.deleteSubject);

module.exports = router;
