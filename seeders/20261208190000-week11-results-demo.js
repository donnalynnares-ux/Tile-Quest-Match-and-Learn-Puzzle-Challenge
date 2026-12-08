'use strict';

const { randomInt } = require('crypto');

const createdAt = new Date('2026-12-01T12:00:00.000Z');
const players = [
  { school_id: '2099-0002', nickname: 'Alex', score: 150 },
  { school_id: '2099-0004', nickname: 'Sam', score: 140 },
  { school_id: '2099-0005', nickname: 'Jordan', score: 120 },
];

module.exports = {
  async up(queryInterface) {
    const [hosts] = await queryInterface.sequelize.query(
      'SELECT user_id FROM users WHERE school_id = :schoolId LIMIT 1',
      { replacements: { schoolId: '2099-0001' } }
    );
    if (!hosts.length) throw new Error('Demo host 2099-0001 is required for the results seed.');
    const hostId = hosts[0].user_id;

    const [sets] = await queryInterface.sequelize.query(
      `SELECT set_id FROM question_sets
       WHERE host_id = :hostId AND title = :title LIMIT 1`,
      { replacements: { hostId, title: 'Week 11 Results Demo' } }
    );
    let setId;
    if (sets.length) {
      setId = sets[0].set_id;
    } else {
      await queryInterface.bulkInsert('question_sets', [{
        host_id: hostId,
        title: 'Week 11 Results Demo',
        subject: 'Tile Quest',
        is_public: true,
        created_at: createdAt,
      }], {});
      const [savedSets] = await queryInterface.sequelize.query(
        `SELECT set_id FROM question_sets
         WHERE host_id = :hostId AND title = :title LIMIT 1`,
        { replacements: { hostId, title: 'Week 11 Results Demo' } }
      );
      setId = savedSets[0].set_id;
    }

    const [existingSessions] = await queryInterface.sequelize.query(
      `SELECT session_id FROM game_sessions
       WHERE host_id = :hostId AND set_id = :setId AND created_at = :createdAt LIMIT 1`,
      { replacements: { hostId, setId, createdAt } }
    );
    let sessionId;
    if (existingSessions.length) {
      sessionId = existingSessions[0].session_id;
    } else {
      let joinPin;
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const candidate = String(randomInt(100000, 1000000));
        const [matches] = await queryInterface.sequelize.query(
          'SELECT session_id FROM game_sessions WHERE join_pin = :joinPin LIMIT 1',
          { replacements: { joinPin: candidate } }
        );
        if (!matches.length) {
          joinPin = candidate;
          break;
        }
      }
      if (!joinPin) throw new Error('Could not allocate a unique six-digit demo game code.');

      await queryInterface.bulkInsert('game_sessions', [{
        set_id: setId,
        host_id: hostId,
        join_pin: joinPin,
        status: 'CLOSED',
        started_at: createdAt,
        ended_at: new Date('2026-12-01T12:30:00.000Z'),
        created_at: createdAt,
      }], {});
      const [savedSessions] = await queryInterface.sequelize.query(
        `SELECT session_id FROM game_sessions
         WHERE host_id = :hostId AND set_id = :setId AND created_at = :createdAt LIMIT 1`,
        { replacements: { hostId, setId, createdAt } }
      );
      sessionId = savedSessions[0].session_id;
    }

    const [levels] = await queryInterface.sequelize.query(
      `SELECT id FROM "levels" WHERE name = :name LIMIT 1`,
      { replacements: { name: 'Level 1 - Easy' } }
    );
    if (!levels.length) throw new Error('Level 1 - Easy is required for the results seed.');

    for (const player of players) {
      const [accounts] = await queryInterface.sequelize.query(
        'SELECT user_id FROM users WHERE school_id = :schoolId LIMIT 1',
        { replacements: { schoolId: player.school_id } }
      );
      if (!accounts.length) throw new Error(`Demo account ${player.school_id} is required.`);
      const userId = accounts[0].user_id;

      const [seats] = await queryInterface.sequelize.query(
        `SELECT player_id FROM players
         WHERE session_id = :sessionId AND user_id = :userId LIMIT 1`,
        { replacements: { sessionId, userId } }
      );
      let playerId;
      if (seats.length) {
        playerId = seats[0].player_id;
      } else {
        await queryInterface.bulkInsert('players', [{
          session_id: sessionId,
          user_id: userId,
          nickname: player.nickname,
          score: player.score,
          last_seen_at: createdAt,
          createdAt,
          updatedAt: createdAt,
        }], {});
        const [savedSeats] = await queryInterface.sequelize.query(
          `SELECT player_id FROM players
           WHERE session_id = :sessionId AND user_id = :userId LIMIT 1`,
          { replacements: { sessionId, userId } }
        );
        playerId = savedSeats[0].player_id;
      }

      const [progress] = await queryInterface.sequelize.query(
        `SELECT progress_id FROM "GameProgress"
         WHERE player_id = :playerId AND level_id = :levelId LIMIT 1`,
        { replacements: { playerId, levelId: levels[0].id } }
      );
      if (!progress.length) {
        await queryInterface.bulkInsert('GameProgress', [{
          player_id: playerId,
          level_id: levels[0].id,
          score: player.score,
          completed: true,
          createdAt,
          updatedAt: createdAt,
        }], {});
      }
    }
  },

  async down(queryInterface) {
    const [hosts] = await queryInterface.sequelize.query(
      'SELECT user_id FROM users WHERE school_id = :schoolId LIMIT 1',
      { replacements: { schoolId: '2099-0001' } }
    );
    if (!hosts.length) return;

    const [sets] = await queryInterface.sequelize.query(
      `SELECT set_id FROM question_sets
       WHERE host_id = :hostId AND title = :title LIMIT 1`,
      { replacements: { hostId: hosts[0].user_id, title: 'Week 11 Results Demo' } }
    );
    if (!sets.length) return;

    const [sessions] = await queryInterface.sequelize.query(
      `SELECT session_id FROM game_sessions
       WHERE host_id = :hostId AND set_id = :setId AND created_at = :createdAt`,
      { replacements: { hostId: hosts[0].user_id, setId: sets[0].set_id, createdAt } }
    );
    if (sessions.length) {
      await queryInterface.bulkDelete(
        'players',
        { session_id: sessions.map((session) => session.session_id) },
        {}
      );
      await queryInterface.bulkDelete(
        'game_sessions',
        { session_id: sessions.map((session) => session.session_id) },
        {}
      );
    }
    await queryInterface.bulkDelete('question_sets', { set_id: sets[0].set_id }, {});
  },
};
