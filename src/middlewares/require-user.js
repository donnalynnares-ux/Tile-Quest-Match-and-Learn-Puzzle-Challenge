'use strict';

const { unauthorized, forbidden } = require('../errors/app-error');

function requireUser(...allowedRoles) {
  const normalized = allowedRoles.flat().map((role) => String(role).toUpperCase());

  return function userGuard(req, res, next) {
    if (!req.user) {
      return next(unauthorized('Authentication required.', 'AUTH_REQUIRED'));
    }

    if (normalized.length && !normalized.includes(String(req.user.role).toUpperCase())) {
      return next(forbidden('You do not have permission to perform this action.'));
    }

    return next();
  };
}

module.exports = requireUser;
