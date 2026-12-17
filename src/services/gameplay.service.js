const { sequelize } = require('../models');
const gameplayRepository = require('../repositories/gameplay.repository');
const sessionService = require('./session.service');
const { notFound, forbidden, conflict, badRequest } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

const BASE_POINTS = 1000;
const ANSWER_LIMIT_SECONDS = 20;

function calculatePoints(isCorrect, elapsedMs) {
  if (!isCorrect || elapsedMs > ANSWER_LIMIT_SECONDS * 1000) return 0;
  const elapsed = Math.max(0, elapsedMs);
  return Math.round(BASE_POINTS * (1 - elapsed / (2 * ANSWER_LIMIT_SECONDS * 1000)));
}

async function findCurrentQuestionOrFail(session) {
  const question = await gameplayRepository.findQuestionAtPosition(session.set_id, session.current_position);
  if (!question) throw conflict('NO_MORE_QUESTIONS', 'This game has no question at the current position.');
  return question;
}

async function currentQuestion(code, user) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'RUNNING') throw conflict('GAME_NOT_RUNNING', 'This game is not running.');
  const seat = await gameplayRepository.findSeat(session.session_id, user.user_id);
  if (!seat) throw forbidden('Join this game before viewing its questions.');

  const question = await findCurrentQuestionOrFail(session);
  const choices = await gameplayRepository.findChoices(question.question_id);
  return {
    question_id: question.question_id,
    current_position: session.current_position,
    question_text: question.question_text,
    limit_seconds: ANSWER_LIMIT_SECONDS,
    choices: choices.map((choice) => ({
      choice_id: choice.choice_id,
      choice_text: choice.choice_text,
    })),
  };
}

async function answer(code, questionId, choiceId, user) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const session = await gameplayRepository.findSession(code, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!session) throw notFound('SESSION_NOT_FOUND', `No session found with code ${code}.`);
      if (session.status !== 'RUNNING') throw conflict('GAME_NOT_RUNNING', 'This game is not running.');

      const player = await gameplayRepository.findSeat(session.session_id, user.user_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!player) throw forbidden('Join this game before submitting an answer.');

      const question = await gameplayRepository.findQuestionAtPosition(session.set_id, session.current_position, {
        transaction,
      });
      if (!question || question.question_id !== questionId) {
        throw conflict('NOT_CURRENT_QUESTION', 'Answer the question currently shown for this game.');
      }

      const choice = await gameplayRepository.findChoice(questionId, choiceId, { transaction });
      if (!choice) throw badRequest('CHOICE_NOT_IN_QUESTION', 'The selected choice does not belong to this question.');

      if (!session.question_started_at) {
        throw conflict('QUESTION_TIMER_NOT_STARTED', 'The current question timer has not started.');
      }
      const questionStartedAt = new Date(session.question_started_at);
      if (Number.isNaN(questionStartedAt.getTime())) {
        throw conflict('QUESTION_TIMER_NOT_STARTED', 'The current question timer has not started.');
      }
      const elapsedMs = Math.max(0, Date.now() - questionStartedAt.getTime());
      const pointsAwarded = calculatePoints(choice.is_correct, elapsedMs);
      await gameplayRepository.createAnswer({
        player_id: player.player_id,
        question_id: question.question_id,
        answer_text: choice.choice_text,
        is_correct: choice.is_correct && elapsedMs <= ANSWER_LIMIT_SECONDS * 1000,
      }, { transaction });

      const score = player.score + pointsAwarded;
      await player.increment('score', { by: pointsAwarded, transaction });
      return {
        question_id: question.question_id,
        choice_id: choice.choice_id,
        is_correct: choice.is_correct && elapsedMs <= ANSWER_LIMIT_SECONDS * 1000,
        elapsed_ms: elapsedMs,
        points_awarded: pointsAwarded,
        score,
      };
    });
  } catch (error) {
    if (constraintOf(error) === 'uq_player_question_answer') {
      throw conflict('QUESTION_ALREADY_ANSWERED', 'You have already answered this question.');
    }
    throw error;
  }
}

async function leaderboard(code, requestedLimit = 10) {
  const session = await sessionService.findOrFail(code);
  const players = await gameplayRepository.listPlayers(session.session_id, requestedLimit);
  let rank = 0;
  let previousScore = null;
  return players.map((player, index) => {
    if (player.score !== previousScore) rank = index + 1;
    previousScore = player.score;
    return {
      rank,
      player_id: player.player_id,
      nickname: player.nickname,
      score: player.score,
    };
  });
}

module.exports = { currentQuestion, answer, leaderboard, calculatePoints, ANSWER_LIMIT_SECONDS, BASE_POINTS };
