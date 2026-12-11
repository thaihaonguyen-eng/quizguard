const AppError = require('../utils/AppError');

/**
 * Restrict route access to users matching one of the allowed roles.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Vui lòng đăng nhập để tiếp tục', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Bạn không có quyền thực hiện thao tác này', 403));
    }

    return next();
  };
}

module.exports = { authorize };
