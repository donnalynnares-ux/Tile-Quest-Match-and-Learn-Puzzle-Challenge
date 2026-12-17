const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const rules = require('../validators/auth.validator');
const validate = require('../middlewares/validate');
const currentUser = require('../middlewares/current-user');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.post('/register', rules.registerRules, validate, controller.register);
router.post('/login', rules.loginRules, validate, controller.login);
router.get('/me', currentUser, requireUser(), controller.me);

module.exports = router;
