'use strict';

function createAuthError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.statusCode = status;
  err.code = code;
  return err;
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return next(createAuthError(401, 'UNAUTHORIZED', 'Authentication required'));
  }
  return next();
}

function requireRole(...allowedRoles) {
  const allowed = allowedRoles
    .flat()
    .map((role) => String(role).trim().toUpperCase());

  return function authorizeRole(req, res, next) {
    if (!req.user) {
      return next(createAuthError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    const currentRole = String(req.user.role || '').trim().toUpperCase();
    if (!allowed.includes(currentRole)) {
      return next(createAuthError(403, 'FORBIDDEN', 'Insufficient permissions'));
    }

    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
};