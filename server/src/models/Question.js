const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Môn học là bắt buộc'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Nội dung câu hỏi là bắt buộc'],
      trim: true,
    },
    options: {
      type: [String],
      required: [true, 'Danh sách đáp án là bắt buộc'],
      validate: {
        validator(val) {
          return (
            Array.isArray(val) &&
            val.length === 4 &&
            val.every((item) => typeof item === 'string' && item.trim().length > 0)
          );
        },
        message: 'Câu hỏi phải có đúng 4 phương án trả lời hợp lệ',
      },
    },
    correctAnswer: {
      type: Number,
      required: [true, 'Đáp án đúng là bắt buộc'],
      min: [0, 'Chỉ số đáp án đúng từ 0 đến 3'],
      max: [3, 'Chỉ số đáp án đúng từ 0 đến 3'],
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: [true, 'Mức độ câu hỏi là bắt buộc'],
      index: true,
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Người tạo là bắt buộc'],
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ subject: 1, difficulty: 1 });

questionSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Question', questionSchema);
