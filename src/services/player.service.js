const playerRepository = require('../repositories/player.repository');
const sessionService = require('./session.service');
const gameInfo = require('../config/game-info');
const { unauthorized, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

async function join(code, nickname, user) {
  try {
    return await playerRepository.withUserLock(user.user_id, async (transaction, account) => {
      if (!account) throw unauthorized('Your account could not be found. Sign in again.');

      const session = await sessionService.findOrFail(code, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (session.status === 'CLOSED') {
        throw conflict('SESSION_ENDED', 'This game has ended and cannot be joined.');
      }

      const seat = await playerRepository.findSeat(session.session_id, user.user_id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (seat) {
        await playerRepository.markSeen(seat, { transaction });
        return { session, player: seat, created: false };
      }

      const activeSeat = await playerRepository.findActiveSeatByUser(user.user_id, transaction);
      if (activeSeat && Number(activeSeat.session_id) !== Number(session.session_id)) {
        throw conflict('ALREADY_IN_GAME', 'You are already playing in another game.');
      }

      if (session.status !== 'LOBBY') {
        throw conflict('SESSION_NOT_JOINABLE', 'This game has already started.');
      }

      const seatsTaken = await playerRepository.countBySession(session.session_id, { transaction });
      if (seatsTaken >= gameInfo.max_players) {
        throw conflict('SESSION_FULL', 'This game is full.');
      }

      const player = await playerRepository.create({
        session_id: session.session_id,
        user_id: user.user_id,
        nickname,
        last_seen_at: new Date(),
      }, { transaction });
      return { session, player, created: true };
    });
  } catch (error) {
    if (constraintOf(error) === 'uq_one_seat') {
      const session = await sessionService.findOrFail(code);
      const existing = await playerRepository.findSeat(session.session_id, user.user_id);
      if (existing) {
        await playerRepository.markSeen(existing);
        return { session, player: existing, created: false };
      }
    }
    throw error;
  }
}

async function listBySession(code) {
  const session = await sessionService.findOrFail(code);
  return playerRepository.findAllBySession(session.session_id);
}

module.exports = { join, listBySession };