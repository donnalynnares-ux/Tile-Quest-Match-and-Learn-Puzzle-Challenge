const questionSetRepository = require('../repositories/question-set.repository');
const { Op } = require('sequelize');
const { notFound, forbidden } = require('../errors/app-error');
const { toOffset } = require('../utils/paginate');

async function findOrFail(id) {
  const questionSet = await questionSetRepository.findById(id);
  if (!questionSet) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  return questionSet;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

async function list(user, query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const { offset } = toOffset({ page, limit });
  const sort = query.sort || 'set_id';
  const order = query.order || 'asc';
  const where = query.q
    ? {
        [Op.or]: [
          { title: { [Op.iLike]: `%${query.q}%` } },
          { subject: { [Op.iLike]: `%${query.q}%` } },
        ],
      }
    : {};
  const options = { where, limit, offset, sort, order };
  const result = user.role === 'ADMIN'
    ? await questionSetRepository.findAndCountAll(options)
    : await questionSetRepository.findAllAndCountByHost(user.user_id, options);
  return { rows: result.rows, total: result.count };
}

async function get(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user) && !questionSet.is_public) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

function create(data, user) {
  return questionSetRepository.create({ ...data, host_id: user.user_id });
}

async function update(id, changes, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  return questionSetRepository.update(questionSet, changes);
}

async function remove(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  await questionSetRepository.remove(questionSet);
}

async function uploadCover(id, file, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  return questionSetRepository.update(questionSet, {
    cover_url: `/uploads/covers/${file.filename}`,
  });
}

module.exports = { list, get, create, update, remove, uploadCover };