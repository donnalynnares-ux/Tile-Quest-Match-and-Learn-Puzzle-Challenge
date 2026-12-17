const { Router } = require('express');
const sessionController = require('../controllers/session.controller');
const gameplayController = require('../controllers/gameplay.controller');
const playerController = require('../controllers/player.controller');
const rules = require('../validators/session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.post('/', requireUser('HOST', 'ADMIN'), rules.createRules, validate, sessionController.create);
router.get('/:code', rules.codeParam, validate, sessionController.get);
router.patch('/:code', requireUser('HOST', 'ADMIN'), rules.statusRules, validate, sessionController.changeStatus);
router.get('/:code/question', requireUser(), rules.codeParam, validate, gameplayController.currentQuestion);
router.post('/:code/answers', requireUser(), rules.answerRules, validate, gameplayController.answer);
router.get('/:code/leaderboard', rules.leaderboardRules, validate, gameplayController.leaderboard);

// Nested routes for players inside a session
router.post('/:code/players', requireUser(), rules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.codeParam, validate, playerController.list);

module.exports = router;