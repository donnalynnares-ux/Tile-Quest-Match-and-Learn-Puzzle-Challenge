'use strict';

const { body, param } = require('express-validator');

const schoolId = () => body('school_id')
  .exists().withMessage('School ID is required')
  .bail()
  .isString().withMessage('School ID must be text')
  .bail()
  .trim()
  .matches(/^[A-Za-z0-9][A-Za-z0-9-]{1,19}$/)
  .withMessage('School ID must be 2 to 20 letters, numbers, or hyphens');

const registerRules = [
  schoolId(),

  body('full_name')
    .exists()
    .withMessage('Full name is required')
    .bail()
    .isString()
    .withMessage('Full name must be text')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),

  body('email')
    .exists()
    .withMessage('Email is required')
    .bail()
    .isString()
    .withMessage('Email must be text')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),

  body('password')
    .exists()
    .notEmpty()
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be text')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 bytes')
    .bail()
    .matches(/(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Password must contain at least one letter and one number'),
];

const loginRules = [
  schoolId(),

  body('password')
    .exists()
    .notEmpty()
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be text')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 bytes'),
];

const userIdParamRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt(),
];

const roleRules = [
  body('role')
    .exists()
    .withMessage('Role is required')
    .bail()
    .isString()
    .withMessage('Role must be text')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['PLAYER', 'HOST', 'ADMIN'])
    .withMessage('Role must be PLAYER, HOST, or ADMIN'),
];

module.exports = {
  registerRules,
  loginRules,
  roleRules,
  userIdParamRules,
};