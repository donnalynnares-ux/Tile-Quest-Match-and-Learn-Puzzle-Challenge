const { GameSession } = require('../models');

function findByCode(code, options = {}) {
  return GameSession.findOne({ where: { join_pin: code }, ...options });
}

function findById(id) {
  return GameSession.findByPk(id);
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes, options = {}) {
  return session.update(changes, options);
}

function withTransaction(work) {
  return GameSession.sequelize.transaction(work);
}

module.exports = { findByCode, findById, create, update, withTransaction };