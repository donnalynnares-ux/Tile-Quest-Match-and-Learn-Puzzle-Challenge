const { Router } = require('express');
const sessionController = require('../controllers/session.controller');
const playerController = require('../controllers/player.controller');
const rules = require('../validators/session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.post(
  '/',
  requireUser('HOST', 'ADMIN'),
  rules.createRules,
  validate,
  sessionController.create
);
router.get('/:code', requireUser(), rules.codeParam, validate, sessionController.get);
router.patch(
  '/:code',
  requireUser('HOST', 'ADMIN'),
  rules.statusRules,
  validate,
  sessionController.changeStatus
);

// Nested routes for players inside a session
router.post('/:code/players', requireUser('PLAYER'), rules.joinRules, validate, playerController.join);
router.get('/:code/players', requireUser(), rules.codeParam, validate, playerController.list);

module.exports = router;
