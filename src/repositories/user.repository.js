const { User } = require('../models');

function findForLogin(schoolId) {
  return User.scope('withPassword').findOne({ where: { school_id: schoolId } });
}

function findById(id) {
  return User.findByPk(id);
}

function create(data) {
  return User.create(data);
}

function findAll() {
  return User.findAll({ order: [['user_id', 'ASC']] });
}

async function updateRole(id, role) {
  const user = await User.findByPk(id);
  if (!user) return null;
  return user.update({ role });
}

module.exports = { findForLogin, findById, create, findAll, updateRole };
