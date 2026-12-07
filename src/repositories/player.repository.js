'use strict';

const db = require('../models');

function getPlayerModel() {
  if (!db.Player) {
    const err = new Error('Player model is not registered in src/models');
    err.status = 500;
    throw err;
  }
  return db.Player;
}

function findSeat(sessionId, userId) {
  return getPlayerModel().findOne({
    where: { session_id: sessionId, user_id: userId },
  });
}

function countBySession(sessionId) {
  return getPlayerModel().count({
    where: { session_id: sessionId },
  });
}

function markSeen(player) {
  return player.update({ last_seen_at: new Date() });
}

function create(data) {
  return getPlayerModel().create(data);
}

function findAllBySession(sessionId) {
  return getPlayerModel().findAll({
    where: { session_id: sessionId },
  });
}

module.exports = {
  findSeat,
  countBySession,
  markSeen,
  create,
  findAllBySession,
};
