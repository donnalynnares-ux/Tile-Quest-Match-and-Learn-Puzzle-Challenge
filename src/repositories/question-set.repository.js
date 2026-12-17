const { QuestionSet } = require('../models');

function findAndCountAll({ where = {}, limit, offset, sort = 'set_id', order = 'asc' }) {
  return QuestionSet.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sort, order.toUpperCase()]],
  });
}

function findAllAndCountByHost(hostId, options) {
  return findAndCountAll({ ...options, where: { host_id: hostId, ...(options.where || {}) } });
}

function findById(id) {
  return QuestionSet.findByPk(id);
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = {
  findAndCountAll,
  findAllAndCountByHost,
  findById,
  create,
  update,
  remove,
};