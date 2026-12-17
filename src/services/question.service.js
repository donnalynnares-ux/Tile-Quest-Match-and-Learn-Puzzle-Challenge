const questionSetRepository = require('../repositories/question-set.repository');
const questionRepository = require('../repositories/question.repository');
const { notFound, forbidden, badRequest } = require('../errors/app-error');
const { toOffset } = require('../utils/paginate');

async function findSetOrFail(setId) {
  const questionSet = await questionSetRepository.findById(setId);
  if (!questionSet) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${setId}.`);
  return questionSet;
}

function canManage(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

async function findQuestionOrFail(setId, questionId) {
  const questionSet = await findSetOrFail(setId);
  const question = await questionRepository.findById(questionId);
  if (!question || question.set_id !== setId) {
    throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in question set ${setId}.`);
  }
  return { questionSet, question };
}

async function list(setId, user, query = {}) {
  const questionSet = await findSetOrFail(setId);
  if (questionSet.host_id !== user.user_id && !questionSet.is_public && user.role !== 'ADMIN') {
    throw forbidden('This question set belongs to another host.');
  }
  const page = query.page || 1;
  const limit = query.limit || 10;
  const { offset } = toOffset({ page, limit });
  const result = await questionRepository.findAndCountBySet(setId, {
    limit,
    offset,
    sort: query.sort || 'question_id',
    order: query.order || 'asc',
    search: query.q,
  });
  return { rows: result.rows, total: result.count };
}

async function get(setId, questionId, user) {
  const { questionSet, question } = await findQuestionOrFail(setId, questionId);
  if (questionSet.host_id !== user.user_id && !questionSet.is_public && user.role !== 'ADMIN') {
    throw forbidden('This question set belongs to another host.');
  }
  return question;
}

function normalizeChoices(choices) {
  return choices.map((choice) => ({
    choice_text: choice.choice_text.trim(),
    is_correct: choice.is_correct,
  }));
}

async function create(setId, data, user) {
  const questionSet = await findSetOrFail(setId);
  if (!canManage(questionSet, user)) throw forbidden('This question set belongs to another host.');
  const choices = normalizeChoices(data.choices);
  if (choices.filter((choice) => choice.is_correct).length !== 1) {
    throw badRequest('INVALID_CHOICES', 'exactly one choice must be correct');
  }
  return questionRepository.createWithChoices(setId, data.question_text, choices);
}

async function update(setId, questionId, changes, user) {
  const { questionSet, question } = await findQuestionOrFail(setId, questionId);
  if (!canManage(questionSet, user)) throw forbidden('This question set belongs to another host.');
  const normalized = {};
  if (changes.question_text !== undefined) normalized.questionText = changes.question_text;
  if (changes.choices !== undefined) {
    normalized.choices = normalizeChoices(changes.choices);
    if (normalized.choices.filter((choice) => choice.is_correct).length !== 1) {
      throw badRequest('INVALID_CHOICES', 'exactly one choice must be correct');
    }
  }
  return questionRepository.updateWithChoices(question, normalized);
}

async function remove(setId, questionId, user) {
  const { questionSet, question } = await findQuestionOrFail(setId, questionId);
  if (!canManage(questionSet, user)) throw forbidden('This question set belongs to another host.');
  await questionRepository.remove(question);
}

module.exports = { list, get, create, update, remove };
