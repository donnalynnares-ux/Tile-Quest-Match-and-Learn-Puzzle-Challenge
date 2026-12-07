const { unauthorized, forbidden } = require('../errors/app-error');

function requireRole(...allowedRoles) {
  const normalized = allowedRoles.flat().map((r) => String(r).toUpperCase());

  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(unauthorized());
    }

    const userRole = String(req.user.role || '').toUpperCase();
    if (!normalized.includes(userRole)) {
      return next(forbidden('You do not have permission to perform this action.'));
    }

    return next();
  };
}

module.exports = requireRole;
