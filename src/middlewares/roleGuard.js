const { sendError } = require("../utils/responseHelper");

function requireRole(role) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return sendError(res, "Unauthorized", 401);
    }

    if (req.user.role !== role) {
      return sendError(res, "Forbidden", 403);
    }

    return next();
  };
}

module.exports = {
  requireRole,
};
