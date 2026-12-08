const crypto = require('crypto');
const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

const NEXT_STATUS = {
  LOBBY: ['RUNNING', 'CLOSED'],
  RUNNING: ['CLOSED'],
  CLOSED: [],
};

function randomCode() {
  return String(crypto.randomInt(100000, 1000000));
}

async function findOrFail(code, options = {}) {
  const session = await sessionRepository.findByCode(code, options);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No session found with code ${code}.`);
  }
  return session;
}

async function create(questionSetId, user) {
  const questionSet = await questionSetRepository.findById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
  }

  const mayUse =
    questionSet.host_id === user.user_id ||
    questionSet.is_public ||
    user.role === 'ADMIN';

  if (!mayUse) {
    throw forbidden('This question set belongs to another host.');
  }

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        set_id: questionSet.set_id,
        host_id: user.user_id,
        join_pin: randomCode(),
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_pin_key') {
        throw error;
      }
    }
  }

  throw conflict('JOIN_CODE_UNAVAILABLE', 'A unique game joining code could not be generated. Try again.');
}

async function get(code) {
  return findOrFail(code);
}

async function changeStatus(code, status, user) {
  return sessionRepository.withTransaction(async (transaction) => {
    const session = await findOrFail(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
      throw forbidden('This game belongs to another host.');
    }

    const allowedStatuses = NEXT_STATUS[session.status] || [];
    if (!allowedStatuses.includes(status)) {
      throw conflict(
        'INVALID_STATUS_CHANGE',
        `A ${session.status} game cannot become ${status}.`
      );
    }

    const changes = { status };
    if (status === 'RUNNING') changes.started_at = new Date();
    if (status === 'CLOSED') changes.ended_at = new Date();

    return sessionRepository.update(session, changes, { transaction });
  });
}

module.exports = { findOrFail, create, get, changeStatus };
