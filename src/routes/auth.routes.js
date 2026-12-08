'use strict';

const express = require('express');
const {
  registerRules,
  loginRules,
} = require('../validators/auth.validator');
const validate = require('../middlewares/validate');
const currentUser = require('../middlewares/current-user');
const requireUser = require('../middlewares/require-user');

function createAuthRoutes(authController) {
  const router = express.Router();

  router.post('/register', registerRules, validate, authController.register);
  router.post('/login', loginRules, validate, authController.login);
  router.get('/me', currentUser, requireUser(), authController.me);

  return router;
}

module.exports = createAuthRoutes;
