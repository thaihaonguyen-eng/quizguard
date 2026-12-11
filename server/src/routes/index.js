const express = require('express');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const subjectRoutes = require('./subject.routes');
const questionRoutes = require('./question.routes');
const examRoutes = require('./exam.routes');
const attemptRoutes = require('./attempt.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'QuizGuard API is running',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/subjects', subjectRoutes);
router.use('/questions', questionRoutes);
router.use('/exams', examRoutes);
router.use('/attempts', attemptRoutes);

module.exports = router;
