'use strict';

const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');
const { toJson } = require('../utils/user-json');

async function list(req, res) {
  const users = await authService.listUsers();
  return res.status(200).json({ users: users.map(toJson) });
}

async function updateRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'], onlyValidData: true });
  const { role } = matchedData(req, { locations: ['body'], onlyValidData: true });
  const user = await authService.updateUserRole(id, role, req.user);
  return res.status(200).json({ user: toJson(user) });
}

module.exports = { list, updateRole };
