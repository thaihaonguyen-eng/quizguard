const userService = require('../services/user.service');
const asyncHandler = require('../utils/asyncHandler');

const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers(req.query);
  res.json({ success: true, data: users });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({
    success: true,
    message: 'Tạo tài khoản thành công',
    data: user,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user._id);
  res.json({
    success: true,
    message: 'Cập nhật tài khoản thành công',
    data: user,
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUser(req.params.id, req.user._id);
  res.json({
    success: true,
    message: 'Xóa tài khoản thành công',
    data: result,
  });
});

module.exports = { listUsers, createUser, updateUser, deleteUser };
