'use strict';

const { body, param } = require('express-validator');

const registerRules = [
  body('school_id')
    .trim()
    .notEmpty()
    .withMessage('School ID is required')
    .isLength({ min: 2, max: 20 })
    .withMessage('School ID must be between 2 and 20 characters'),

  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
];

const loginRules = [
  body('school_id')
    .trim()
    .notEmpty()
    .withMessage('School ID is required'),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

const userIdParamRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt(),
];

const roleRules = [
  body('role')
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