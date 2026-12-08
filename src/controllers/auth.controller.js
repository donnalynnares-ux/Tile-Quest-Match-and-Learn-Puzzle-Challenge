'use strict';

const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');
const { toJson } = require('../utils/user-json');

async function register(req, res) {
  const data = matchedData(req, { locations: ['body'], onlyValidData: true });
  const user = await authService.register({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    password: data.password,
  });
  return res.status(201).json({ user: toJson(user) });
}

async function login(req, res) {
  const data = matchedData(req, { locations: ['body'], onlyValidData: true });
  const result = await authService.login({
    school_id: data.school_id,
    password: data.password,
  });
  return res.status(200).json({
    token: result.token,
    token_type: result.token_type,
    expires_in: result.expires_in,
    user: toJson(result.user),
  });
}

function me(req, res) {
  return res.status(200).json({ user: toJson(req.user) });
}

module.exports = { register, login, me };
