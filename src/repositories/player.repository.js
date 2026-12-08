'use strict';

const db = require('../models');

function withUserLock(userId, work) {
  return db.sequelize.transaction(async (transaction) => {
    const user = await db.User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    return work(transaction, user);
  });
}

function getPlayerModel() {
  if (!db.Player) {
    const err = new Error('Player model is not registered in src/models');
    err.status = 500;
    throw err;
  }
  return db.Player;
}

function findSeat(sessionId, userId, options = {}) {
  return getPlayerModel().findOne({
    where: { session_id: sessionId, user_id: userId },
    ...options,
  });
}

function countBySession(sessionId, options = {}) {
  return getPlayerModel().count({
    where: { session_id: sessionId },
    ...options,
  });
}

function markSeen(player, options = {}) {
  return player.update({ last_seen_at: new Date() }, options);
}

function create(data, options = {}) {
  return getPlayerModel().create(data, options);
}

function findAllBySession(sessionId, options = {}) {
  return getPlayerModel().findAll({
    where: { session_id: sessionId },
    order: [['player_id', 'ASC']],
    ...options,
  });
}

async function findActiveSeatByUser(userId, transaction) {
  const rows = await db.sequelize.query(
    `SELECT p.player_id, p.session_id
     FROM players AS p
     INNER JOIN game_sessions AS s ON s.session_id = p.session_id
     WHERE p.user_id = :userId
       AND s.status <> 'CLOSED'
     LIMIT 1`,
    {
      replacements: { userId },
      transaction,
      type: db.Sequelize.QueryTypes.SELECT,
    }
  );
  return rows[0] || null;
}

module.exports = {
  withUserLock,
  findSeat,
  countBySession,
  markSeen,
  create,
  findAllBySession,
  findActiveSeatByUser,
};
