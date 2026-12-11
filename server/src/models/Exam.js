const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Tên phòng thi là bắt buộc'],
      trim: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Môn học là bắt buộc'],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Giảng viên tạo phòng là bắt buộc'],
      index: true,
    },
    roomCode: {
      type: String,
      required: [true, 'Mã phòng thi là bắt buộc'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Thời lượng làm bài là bắt buộc'],
      min: [1, 'Thời lượng tối thiểu 1 phút'],
      max: [300, 'Thời lượng tối đa 300 phút'],
    },
    questionConfig: {
      easy: { type: Number, default: 0, min: 0 },
      medium: { type: Number, default: 0, min: 0 },
      hard: { type: Number, default: 0, min: 0 },
    },
    passingScore: {
      type: Number,
      default: 5,
      min: [0, 'Điểm đạt tối thiểu 0'],
      max: [10, 'Điểm đạt tối đa 10'],
    },
    maxTabSwitches: {
      type: Number,
      default: 3,
      min: [0, 'Ngưỡng chuyển tab tối thiểu là 0'],
    },
    maxViolations: {
      type: Number,
      default: 3,
      min: [0, 'Số lần vi phạm tối đa phải >= 0 (0 là không giới hạn)'],
    },
    shuffleOptions: {
      type: Boolean,
      default: true,
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

examSchema.virtual('totalQuestions').get(function getTotalQuestions() {
  const cfg = this.questionConfig || {};
  return (cfg.easy || 0) + (cfg.medium || 0) + (cfg.hard || 0);
});

module.exports = mongoose.model('Exam', examSchema);
