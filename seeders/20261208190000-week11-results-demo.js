'use strict';

const { randomInt } = require('crypto');

const seedMarker = new Date('2026-12-01T12:00:00.000Z');
const players = [
  { schoolId: '2099-0002', nickname: 'Alex', score: 150 },
  { schoolId: '2099-0004', nickname: 'Sam', score: 140 },
  { schoolId: '2099-0005', nickname: 'Jordan', score: 120 },
];

module.exports = {
  async up(queryInterface) {
    const [legacyUsers] = await queryInterface.sequelize.query(
      'SELECT id FROM "Users" WHERE username = :username LIMIT 1',
      { replacements: { username: 'tilequest-demo' } }
    );
    if (!legacyUsers.length) {
      await queryInterface.bulkInsert('Users', [{
        username: 'tilequest-demo',
        score: 0,
        currentLevel: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }], {});
    }

    const [accounts] = await queryInterface.sequelize.query(
      'SELECT user_id, school_id FROM "users" WHERE school_id IN (:schoolIds)',
      { replacements: { schoolIds: ['2099-0001', ...players.map((player) => player.schoolId)] } }
    );
    const accountBySchoolId = new Map(accounts.map((account) => [account.school_id, account]));
    const host = accountBySchoolId.get('2099-0001');
    if (!host) throw new Error('The Week 11 results seed requires demo host 2099-0001.');

    const [questionSets] = await queryInterface.sequelize.query(
      `SELECT set_id FROM question_sets
       WHERE host_id = :hostId AND title = :title LIMIT 1`,
      { replacements: { hostId: host.user_id, title: 'Week 11 Results Demo' } }
    );
    let setId;
    if (questionSets.length) {
      setId = questionSets[0].set_id;
    } else {
      await queryInterface.bulkInsert('question_sets', [{
        host_id: host.user_id,
        title: 'Week 11 Results Demo',
        subject: 'Tile Quest',
        is_public: true,
        created_at: seedMarker,
      }], {});
      const [savedSets] = await queryInterface.sequelize.query(
        `SELECT set_id FROM question_sets
         WHERE host_id = :hostId AND title = :title LIMIT 1`,
        { replacements: { hostId: host.user_id, title: 'Week 11 Results Demo' } }
      );
      setId = savedSets[0].set_id;
    }

    const [existingSessions] = await queryInterface.sequelize.query(
      `SELECT session_id, join_pin FROM game_sessions
       WHERE host_id = :hostId AND set_id = :setId AND created_at = :createdAt LIMIT 1`,
      { replacements: { hostId: host.user_id, setId, createdAt: seedMarker } }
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

      const startedAt = new Date('2026-12-01T12:00:00.000Z');
      const endedAt = new Date('2026-12-01T12:30:00.000Z');
      await queryInterface.bulkInsert('game_sessions', [{
        set_id: setId,
        host_id: host.user_id,
        join_pin: joinPin,
        status: 'CLOSED',
        started_at: startedAt,
        ended_at: endedAt,
        created_at: seedMarker,
      }], {});
      const [savedSessions] = await queryInterface.sequelize.query(
        `SELECT session_id FROM game_sessions
         WHERE host_id = :hostId AND set_id = :setId AND created_at = :createdAt LIMIT 1`,
        { replacements: { hostId: host.user_id, setId, createdAt: seedMarker } }
      );
      sessionId = savedSessions[0].session_id;
    }

    const [levels] = await queryInterface.sequelize.query(
      `SELECT id FROM "levels" WHERE name = :name LIMIT 1`,
      { replacements: { name: 'Level 1 - Easy' } }
    );
    if (!levels.length) throw new Error('The Week 11 results seed requires Level 1 - Easy.');

    for (const player of players) {
      const account = accountBySchoolId.get(player.schoolId);
      if (!account) throw new Error(`The Week 11 results seed requires account ${player.schoolId}.`);

      const [existingPlayers] = await queryInterface.sequelize.query(
        `SELECT player_id FROM players
         WHERE session_id = :sessionId AND user_id = :userId LIMIT 1`,
        { replacements: { sessionId, userId: account.user_id } }
      );
      let playerId;
      if (existingPlayers.length) {
        playerId = existingPlayers[0].player_id;
      } else {
        await queryInterface.bulkInsert('players', [{
          session_id: sessionId,
          user_id: account.user_id,
          nickname: player.nickname,
          score: player.score,
          createdAt: new Date(),
          updatedAt: new Date(),
        }], {});
        const [savedPlayers] = await queryInterface.sequelize.query(
          `SELECT player_id FROM players
           WHERE session_id = :sessionId AND user_id = :userId LIMIT 1`,
          { replacements: { sessionId, userId: account.user_id } }
        );
        playerId = savedPlayers[0].player_id;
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
          createdAt: new Date(),
          updatedAt: new Date(),
        }], {});
      }
    }
  },

  async down(queryInterface) {
    const [hostRows] = await queryInterface.sequelize.query(
      'SELECT user_id FROM "users" WHERE school_id = :schoolId LIMIT 1',
      { replacements: { schoolId: '2099-0001' } }
    );
    if (!hostRows.length) return;

    const [sets] = await queryInterface.sequelize.query(
      `SELECT set_id FROM question_sets
       WHERE host_id = :hostId AND title = :title LIMIT 1`,
      { replacements: { hostId: hostRows[0].user_id, title: 'Week 11 Results Demo' } }
    );
    if (sets.length) {
      const [sessions] = await queryInterface.sequelize.query(
        `SELECT session_id FROM game_sessions
         WHERE host_id = :hostId AND set_id = :setId AND created_at = :createdAt`,
        { replacements: { hostId: hostRows[0].user_id, setId: sets[0].set_id, createdAt: seedMarker } }
      );
      if (sessions.length) {
        await queryInterface.bulkDelete('players', { session_id: sessions.map((session) => session.session_id) }, {});
        await queryInterface.bulkDelete('game_sessions', { session_id: sessions.map((session) => session.session_id) }, {});
      }
      await queryInterface.bulkDelete('question_sets', { set_id: sets[0].set_id }, {});
    }
    await queryInterface.bulkDelete('Users', { username: 'tilequest-demo' }, {});
  },
};
