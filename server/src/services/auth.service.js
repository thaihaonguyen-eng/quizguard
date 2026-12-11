const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

function signToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register({ fullName, email, password, role }) {
  if (!fullName || !email || !password) {
    throw new AppError('Vui lòng nhập đầy đủ họ tên, email và mật khẩu', 400);
  }

  const requestedRole = role ? String(role).toLowerCase() : 'student';
  if (requestedRole === 'admin') {
    throw new AppError('Không thể tự đăng ký tài khoản Quản trị viên', 403);
  }

  if (!['student', 'teacher'].includes(requestedRole)) {
    throw new AppError('Vai trò đăng ký không hợp lệ', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('Email này đã được sử dụng', 409);
  }

  const user = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    password,
    role: requestedRole,
  });

  const token = signToken(user);
  return { user: user.toJSON(), token };
}

async function login({ email, password }) {
  if (!email || !password) {
    throw new AppError('Vui lòng nhập email và mật khẩu', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  if (!user.isActive) {
    throw new AppError('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  const token = signToken(user);
  return { user: user.toJSON(), token };
}

async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản', 404);
  }
  return user.toJSON();
}

module.exports = {
  signToken,
  register,
  login,
  getMe,
};
