const { GameSession, Player, Question, Choice, Answer } = require('../models');

function findSession(code, options = {}) {
  return GameSession.findOne({ where: { join_pin: code }, ...options });
}

function findSeat(sessionId, userId, options = {}) {
  return Player.findOne({ where: { session_id: sessionId, user_id: userId }, ...options });
}

function findQuestionAtPosition(setId, position, options = {}) {
  return Question.findOne({
    where: { set_id: setId },
    attributes: ['question_id', 'question_text'],
    order: [['question_id', 'ASC']],
    limit: 1,
    offset: position - 1,
    ...options,
  });
}

function countQuestions(setId) {
  return Question.count({ where: { set_id: setId } });
}

function findChoices(questionId) {
  return Choice.findAll({
    where: { question_id: questionId },
    attributes: ['choice_id', 'choice_text'],
    order: [['choice_id', 'ASC']],
  });
}

function findChoice(questionId, choiceId, options = {}) {
  return Choice.findOne({ where: { question_id: questionId, choice_id: choiceId }, ...options });
}

function createAnswer(data, options = {}) {
  return Answer.create(data, options);
}

function listPlayers(sessionId, limit) {
  return Player.findAll({
    where: { session_id: sessionId },
    attributes: ['player_id', 'nickname', 'score'],
    order: [['score', 'DESC'], ['nickname', 'ASC']],
    limit,
  });
}

module.exports = {
  findSession,
  findSeat,
  findQuestionAtPosition,
  countQuestions,
  findChoices,
  findChoice,
  createAnswer,
  listPlayers,
};
