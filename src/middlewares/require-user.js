const { unauthorized } = require('../errors/app-error');

function requireUser(req, res, next) {
  if (!req.user) {
    return next(unauthorized());
  }
  return next();
}

module.exports = requireUser;
