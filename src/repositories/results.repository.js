'use strict';

const { sequelize } = require('../models');
const { QueryTypes } = require('sequelize');

function normalizeSince(since) {
  if (!since) {
    return null;
  }

  const date = since instanceof Date ? since : new Date(since);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function findFinishedGamePlayers(since = null) {
  const normalizedSince = normalizeSince(since);

  const sql = `
    SELECT
      s.join_pin AS session_code,
      s.started_at,
      s.ended_at,
      u.school_id,
      p.nickname,
      p.score,
      (
        (SELECT COUNT(*) FROM answers a WHERE a.player_id = p.player_id)
        = (SELECT COUNT(*) FROM questions q WHERE q.set_id = s.set_id)
      ) AS completed
    FROM game_sessions s
    JOIN players p ON p.session_id = s.session_id
    JOIN users u ON u.user_id = p.user_id
    WHERE s.status = 'CLOSED'
      AND (:since IS NULL OR s.ended_at > :since)
    ORDER BY s.ended_at DESC, p.score DESC
  `;

  return sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements: {
      since: normalizedSince,
    },
  });
}

module.exports = {
  findFinishedGamePlayers,
};