'use strict';

const resultsRepository = require('../repositories/results.repository');

function rankPlayers(players = []) {
  const completedPlayers = players
    .filter((p) => Boolean(p && p.completed))
    .slice()
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const incompletePlayers = players.filter((p) => !p || !p.completed);

  let currentRank = 0;
  let previousScore = null;

  const rankedCompleted = completedPlayers.map((player, index) => {
    const score = player.score ?? 0;
    if (index === 0 || score !== previousScore) {
      currentRank = index + 1;
      previousScore = score;
    }

    return {
      ...player,
      score,
      rank: currentRank,
    };
  });

  const rankedIncomplete = incompletePlayers.map((player) => ({
    ...player,
    score: player.score ?? 0,
    rank: null,
  }));

  return [...rankedCompleted, ...rankedIncomplete];
}

async function getResults({ since = null } = {}) {
  const rows = await resultsRepository.findFinishedGamePlayers(since);
  const sessionsMap = new Map();

  for (const row of rows) {
    const key = row.session_code;
    if (!sessionsMap.has(key)) {
      sessionsMap.set(key, {
        session_code: row.session_code,
        started_at: row.started_at,
        ended_at: row.ended_at,
        players: [],
      });
    }

    sessionsMap.get(key).players.push({
      school_id: row.school_id,
      nickname: row.nickname,
      score: Number(row.score ?? 0),
      completed: Boolean(row.completed),
    });
  }

  const results = Array.from(sessionsMap.values()).map((session) => {
    const ranked = rankPlayers(session.players);
    const podium = ranked.filter((p) => p.rank !== null);

    return {
      session_code: session.session_code,
      started_at: session.started_at,
      ended_at: session.ended_at,
      podium,
      players: ranked,
    };
  });

  return { results };
}

module.exports = {
  rankPlayers,
  getResults,
  listResults: getResults,
};