const { body, param, query } = require('express-validator');

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

const choicesRules = [
  body('choices')
    .isArray({ min: 2, max: 6 }).withMessage('choices must contain 2 to 6 answers')
    .bail()
    .custom((choices) => {
      if (!choices.every((choice) => choice && typeof choice.choice_text === 'string')) {
        throw new Error('each choice must have choice_text text');
      }
      if (!choices.every((choice) => typeof choice.is_correct === 'boolean')) {
        throw new Error('each choice must have is_correct true or false');
      }
      if (choices.filter((choice) => choice.is_correct).length !== 1) {
        throw new Error('exactly one choice must be correct');
      }
      if (choices.some((choice) => choice.choice_text.trim().length < 1 || choice.choice_text.trim().length > 255)) {
        throw new Error('choice_text must be 1 to 255 characters');
      }
      return true;
    }),
];

const createRules = [
  body('question_text')
    .exists().withMessage('question_text is required')
    .bail()
    .isString().withMessage('question_text must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 1000 }).withMessage('question_text must be 3 to 1000 characters'),
  ...choicesRules,
];

const updateRules = [
  body('question_text')
    .optional()
    .isString().withMessage('question_text must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 1000 }).withMessage('question_text must be 3 to 1000 characters'),
  body('choices').optional().isArray({ min: 2, max: 6 }).withMessage('choices must contain 2 to 6 answers'),
  body('choices.*.choice_text').optional().isString().bail().trim().isLength({ min: 1, max: 255 }),
  body('choices.*.is_correct').optional().isBoolean({ strict: true }).withMessage('is_correct must be true or false'),
  body().custom((value) => {
    if (!value.question_text && !value.choices) throw new Error('send question_text or choices');
    return true;
  }),
  body('choices').custom((choices) => {
    if (choices === undefined) return true;
    if (choices.filter((choice) => choice.is_correct === true).length !== 1) {
      throw new Error('exactly one choice must be correct');
    }
    return true;
  }),
];

const searchRules = [
  query('q').optional().isString().bail().trim().isLength({ max: 100 }),
];

module.exports = { questionIdParam, createRules, updateRules, searchRules };
