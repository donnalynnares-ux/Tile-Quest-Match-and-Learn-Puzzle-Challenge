'use strict';

// The single place that maps URLs to route files.
const { Router } = require('express');
const currentUser = require('../middlewares/current-user');
const models = require('../models');
const createAuthService = require('../services/auth.service');
const createAuthController = require('../controllers/auth.controller');
const createAuthRoutes = require('./auth.routes');

const router = Router();

const authService = createAuthService(models);
const authController = createAuthController(authService);

// Hub Contract endpoints: open to everyone, so they come before currentUser.
router.use('/health', require('./health.routes'));
router.use('/game-info', require('./game-info.routes'));
router.use('/auth', createAuthRoutes(authController));

// From here on, req.user says who is calling (or null).
router.use(currentUser);

// Mount your modules here, one line each. For example:
// router.use('/question-sets', require('./question-set.routes'));
// router.use('/sessions', require('./session.routes'));

module.exports = router;