'use strict';

const { Router } = require('express');
const controller = require('../controllers/user.controller');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const { roleRules, userIdParamRules } = require('../validators/auth.validator');

const router = Router();

router.use(requireUser('ADMIN'));

router.get('/', controller.list);
router.patch('/:id/role', userIdParamRules, roleRules, validate, controller.updateRole);

module.exports = router;
