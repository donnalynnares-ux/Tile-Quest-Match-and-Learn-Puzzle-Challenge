'use strict';

const jwt = require('jsonwebtoken');
const { User } = require('../models');

async function currentUser(req, res, next) {
  req.user = null;

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next();
  }

  try {
    const secret = process.env.JWT_SECRET || 'dev-secret';
    const payload = jwt.verify(token, secret);
    const userId = payload.id || payload.sub || payload.userId;

    if (userId) {
      const user = await User.findByPk(userId, {
        attributes: { exclude: ['password_hash'] },
      });
      if (user) {
        req.user = user;
      }
    }
  } catch (_err) {
    req.user = null;
  }

  return next();
}

module.exports = currentUser;