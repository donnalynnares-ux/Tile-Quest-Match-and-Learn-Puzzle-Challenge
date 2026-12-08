'use strict';

const jwt = require('jsonwebtoken');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { toJson } = require('../utils/user-json');
const { unauthorized } = require('../errors/app-error');

async function currentUser(req, res, next) {
  const authorization = req.get('Authorization');
  req.user = null;
  if (!authorization) return next();

  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match) {
    return next(unauthorized('A valid bearer token is required.', 'INVALID_TOKEN'));
  }

  let claims;
  try {
    claims = token.verify(match[1]);
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.NotBeforeError
    ) {
      return next(unauthorized('The bearer token is invalid or expired.', 'INVALID_TOKEN'));
    }
    return next(error);
  }

  const user = await userRepository.findById(claims.sub);
  if (!user) {
    return next(unauthorized('The bearer token is invalid or expired.', 'INVALID_TOKEN'));
  }

  req.user = toJson(user);
  return next();
}

module.exports = currentUser;
