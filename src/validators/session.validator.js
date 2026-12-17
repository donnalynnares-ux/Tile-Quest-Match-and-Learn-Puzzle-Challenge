const { body, param, query } = require('express-validator');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');

const createRules = [
  body('set_id')
    .exists().withMessage('set_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('set_id must be a positive integer')
    .toInt(),
];

const statusRules = [
  codeParam,
  body('status').optional().isIn(['RUNNING', 'CLOSED']).withMessage('status must be RUNNING or CLOSED'),
  body('current_position')
    .optional()
    .isInt({ min: 1 }).withMessage('current_position must be a positive whole number')
    .toInt(),
  body().custom((value) => {
    if (!value || (!Object.hasOwn(value, 'status') && !Object.hasOwn(value, 'current_position'))) {
      throw new Error('send status or current_position');
    }
    if (Object.hasOwn(value, 'status') && Object.hasOwn(value, 'current_position')) {
      throw new Error('send either status or current_position, not both');
    }
    return true;
  }),
];

const answerRules = [
  codeParam,
  body('question_id').isInt({ min: 1 }).withMessage('question_id must be a positive whole number').toInt(),
  body('choice_id').isInt({ min: 1 }).withMessage('choice_id must be a positive whole number').toInt(),
  body().custom((value) => {
    const allowed = ['question_id', 'choice_id'];
    if (Object.keys(value || {}).some((key) => !allowed.includes(key))) {
      throw new Error('only question_id and choice_id are accepted');
    }
    return true;
  }),
];

const leaderboardRules = [
  codeParam,
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50').toInt(),
];

const joinRules = [
  codeParam,
  body('nickname')
    .exists().withMessage('nickname is required')
    .bail()
    .isString().withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 24 }).withMessage('nickname must be 2 to 24 characters long'),
];

module.exports = { codeParam, createRules, statusRules, joinRules, answerRules, leaderboardRules };