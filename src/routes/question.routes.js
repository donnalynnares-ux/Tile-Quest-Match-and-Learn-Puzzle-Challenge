const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { envelope } = require('../utils/paginate');

function toJson(question) {
  return {
    id: question.question_id,
    set_id: question.set_id,
    question_text: question.question_text,
    answer: question.answer,
    choices: (question.choices || []).map((choice) => ({
      id: choice.choice_id,
      choice_text: choice.choice_text,
      is_correct: choice.is_correct,
    })),
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const query = matchedData(req, { locations: ['query'] });
  const result = await questionService.list(id, req.user, query);
  res.status(200).json(envelope(result.rows.map(toJson), result.total, query));
}

async function get(req, res) {
  const { id, questionId } = matchedData(req);
  const question = await questionService.get(id, questionId, req.user);
  res.status(200).json(toJson(question));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.create(id, data, req.user);
  res.status(201).json(toJson(question));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req);
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json(toJson(question));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req);
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { list, get, create, update, remove };
