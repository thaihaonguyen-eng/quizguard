const User = require('../models/User');
const AppError = require('../utils/AppError');

async function listUsers({ role, search } = {}) {
  const filter = {};
  if (role && ['admin', 'teacher', 'student'].includes(role)) {
    filter.role = role;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }];
  }

  return User.find(filter).sort({ createdAt: -1 });
}

async function createUser({ fullName, email, password, role, isActive }) {
  if (!fullName || !email || !password) {
    throw new AppError('Vui lòng nhập đầy đủ họ tên, email và mật khẩu', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('Email đã tồn tại trong hệ thống', 409);
  }

  const user = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    password,
    role: role || 'student',
    isActive: typeof isActive === 'boolean' ? isActive : true,
  });

  return user.toJSON();
}

async function updateUser(targetId, payload, currentUserId) {
  const user = await User.findById(targetId).select('+password');
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản', 404);
  }

  const isSelf = user._id.toString() === String(currentUserId);
  if (isSelf) {
    if (payload.role && payload.role !== user.role) {
      throw new AppError('Không thể tự thay đổi vai trò của chính mình', 400);
    }
    if (typeof payload.isActive === 'boolean' && payload.isActive === false) {
      throw new AppError('Không thể tự khóa tài khoản của chính mình', 400);
    }
  }

  if (payload.fullName !== undefined) {
    user.fullName = String(payload.fullName).trim();
  }
  if (payload.email !== undefined) {
    const nextEmail = String(payload.email).toLowerCase().trim();
    if (nextEmail !== user.email) {
      const dup = await User.findOne({ email: nextEmail, _id: { $ne: user._id } });
      if (dup) {
        throw new AppError('Email đã được sử dụng bởi tài khoản khác', 409);
      }
      user.email = nextEmail;
    }
  }
  if (payload.role !== undefined) {
    user.role = payload.role;
  }
  if (typeof payload.isActive === 'boolean') {
    user.isActive = payload.isActive;
  }
  if (payload.password && String(payload.password).trim().length > 0) {
    user.password = String(payload.password);
  }

  await user.save();
  return user.toJSON();
}

async function deleteUser(targetId, currentUserId) {
  if (String(targetId) === String(currentUserId)) {
    throw new AppError('Không thể tự xóa tài khoản đang đăng nhập', 400);
  }

  const user = await User.findByIdAndDelete(targetId);
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản', 404);
  }
  return { deletedId: targetId };
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
};
