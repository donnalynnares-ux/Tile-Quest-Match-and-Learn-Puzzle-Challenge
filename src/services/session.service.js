const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const gameplayRepository = require('../repositories/gameplay.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

const NEXT_STATUS = {
  LOBBY: ['RUNNING', 'CLOSED'],
  RUNNING: ['CLOSED'],
  CLOSED: [],
};

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No session found with code ${code}.`);
  return session;
}

async function create(questionSetId, user) {
  const questionSet = await questionSetRepository.findById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
  }
  const mayUse = questionSet.host_id === user.user_id || questionSet.is_public || user.role === 'ADMIN';
  if (!mayUse) throw forbidden('This question set belongs to another host.');

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        set_id: questionSet.set_id,
        host_id: user.user_id,
        join_pin: randomCode(),
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_pin_key') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

async function get(code) {
  return findOrFail(code);
}

async function changeStatus(code, changes, user) {
  const session = await findOrFail(code);
  if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This game belongs to another host.');
  }
  if (changes.current_position !== undefined) {
    if (session.status !== 'RUNNING') {
      throw conflict('INVALID_STATUS_CHANGE', `A ${session.status} game cannot advance its question.`);
    }
    if (changes.current_position !== session.current_position + 1) {
      throw conflict('NOT_NEXT_QUESTION', 'Only the next question can be selected.');
    }
    const questionCount = await gameplayRepository.countQuestions(session.set_id);
    if (changes.current_position > questionCount) {
      throw conflict('NO_MORE_QUESTIONS', 'There are no more questions in this game.');
    }
    return sessionRepository.update(session, {
      current_position: changes.current_position,
      question_started_at: new Date(),
    });
  }
  const { status } = changes;
  if (!NEXT_STATUS[session.status].includes(status)) {
    throw conflict('INVALID_STATUS_CHANGE', `A ${session.status} game cannot become ${status}.`);
  }
  const statusChanges = { status };
  if (status === 'RUNNING') {
    statusChanges.started_at = new Date();
    statusChanges.current_position = 1;
    statusChanges.question_started_at = new Date();
  }
  if (status === 'CLOSED') statusChanges.ended_at = new Date();
  return sessionRepository.update(session, statusChanges);
}

module.exports = { findOrFail, create, get, changeStatus };