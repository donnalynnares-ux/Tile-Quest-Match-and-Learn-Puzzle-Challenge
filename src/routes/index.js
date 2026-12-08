'use strict';

// The single place that maps URLs to route files.
const { Router } = require('express');
const currentUser = require('../middlewares/current-user');
const createAuthRoutes = require('./auth.routes');
const authController = require('../controllers/auth.controller');

const router = Router();

// Hub Contract endpoints: open to everyone, so they come before currentUser.
router.use('/health', require('./health.routes'));
router.use('/game-info', require('./game-info.routes'));
router.use('/results', require('./results.routes'));

router.use('/auth', createAuthRoutes(authController));
router.use('/users', currentUser, require('./user.routes'));
router.use('/question-sets', currentUser, require('./question-set.routes'));
router.use('/sessions', currentUser, require('./session.routes'));
router.use('/', require('./docs.routes'));

module.exports = router;
