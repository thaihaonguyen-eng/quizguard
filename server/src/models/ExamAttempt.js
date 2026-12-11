const mongoose = require('mongoose');

const questionSnapshotSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    options: {
      type: [String],
      required: true,
    },
    optionOrder: {
      type: [Number],
      default: [0, 1, 2, 3],
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true,
    },
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
    explanation: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    selectedOption: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const violationLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'tab_switch',
        'window_blur',
        'exit_fullscreen',
        'disconnected',
        'teacher_warning',
        'time_extended',
        'force_submitted',
        'attempt_reopened',
      ],
      default: 'tab_switch',
    },
    message: {
      type: String,
      default: '',
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      alias: 'occurredAt',
    },
  },
  { _id: false }
);

const examAttemptSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    questions: {
      type: [questionSnapshotSchema],
      default: [],
    },
    answers: {
      type: [answerSchema],
      default: [],
    },
    startedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'expired'],
      default: 'in_progress',
    },
    score: {
      type: Number,
      default: null,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      required: true,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    tabSwitchCount: {
      type: Number,
      default: 0,
    },
    violationCount: {
      type: Number,
      default: 0,
    },
    violationLogs: {
      type: [violationLogSchema],
      default: [],
    },
    autoSubmitted: {
      type: Boolean,
      default: false,
    },
    autoSubmitReason: {
      type: String,
      enum: [null, 'timeout', 'max_violations', 'teacher_force_submit'],
      default: null,
    },
    extendedMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

examAttemptSchema.index({ exam: 1, student: 1 }, { unique: true });
examAttemptSchema.index({ status: 1, expiresAt: 1 });

examAttemptSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('ExamAttempt', examAttemptSchema);
