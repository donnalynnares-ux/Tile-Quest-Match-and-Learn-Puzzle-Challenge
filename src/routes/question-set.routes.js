const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const rules = require('../validators/question-set.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const { pageRules, sortRules } = require('../validators/list.validator');
const uploadCover = require('../middlewares/upload-cover');
const questionController = require('./question.routes');
const questionRules = require('../validators/question.validator');
const { query } = require('express-validator');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));

router.get(
  '/',
  [...pageRules, ...sortRules(['set_id', 'title', 'subject', 'is_public', 'created_at']),
    query('q').optional().isString().bail().trim().isLength({ max: 100 })],
  validate,
  controller.list
);
router.post('/', rules.createRules, validate, controller.create);
router.post('/:id/cover', rules.idParam, validate, uploadCover, controller.uploadCover);
router.get('/:id/questions', [rules.idParam, ...pageRules, ...sortRules(['question_id', 'question_text', 'created_at']), ...questionRules.searchRules], validate, questionController.list);
router.post('/:id/questions', [rules.idParam, ...questionRules.createRules], validate, questionController.create);
router.get('/:id/questions/:questionId', [rules.idParam, questionRules.questionIdParam], validate, questionController.get);
router.patch('/:id/questions/:questionId', [rules.idParam, questionRules.questionIdParam, ...questionRules.updateRules], validate, questionController.update);
router.delete('/:id/questions/:questionId', [rules.idParam, questionRules.questionIdParam], validate, questionController.remove);
router.get('/:id', rules.idParam, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);

module.exports = router;