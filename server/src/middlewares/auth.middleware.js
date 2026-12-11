const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verify JWT Bearer token and attach authenticated User to req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Vui lòng đăng nhập để tiếp tục', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Token xác thực không hợp lệ', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Phiên đăng nhập đã hết hạn', 401);
    }
    throw new AppError('Token xác thực không hợp lệ', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('Tài khoản không tồn tại hoặc đã bị xóa', 401);
  }

  if (!user.isActive) {
    throw new AppError('Tài khoản của bạn đã bị khóa', 403);
  }

  req.user = user;
  next();
});

module.exports = { authenticate };
