'use strict';

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('users', [
      {
        school_id: '2099-0001',
        full_name: 'Alex Player',
        email: 'alex.player@aklatarena.test',
        role: 'PLAYER',
        created_at: now,
      },
      {
        school_id: '2099-0002',
        full_name: 'Sam Player',
        email: 'sam.player@aklatarena.test',
        role: 'PLAYER',
        created_at: now,
      },
      {
        school_id: '2099-0004',
        full_name: 'Jordan Player',
        email: 'jordan.player@aklatarena.test',
        role: 'PLAYER',
        created_at: now,
      },
    ], {});

    const [[host]] = await queryInterface.sequelize.query(
      "SELECT user_id FROM users WHERE school_id = '2099-0003'"
    );
    await queryInterface.bulkInsert('question_sets', [
      {
        host_id: host.user_id,
        title: 'Tile Quest Demo',
        subject: 'General knowledge',
        is_public: true,
        created_at: now,
      },
    ], {});
    const [[questionSet]] = await queryInterface.sequelize.query(
      "SELECT set_id FROM question_sets WHERE title = 'Tile Quest Demo'"
    );
    await queryInterface.bulkInsert('questions', [
      {
        set_id: questionSet.set_id,
        question_text: 'Which tiles form a matching pair?',
        answer: 'Matching tiles',
        created_at: now,
      },
    ], {});
    const [[question]] = await queryInterface.sequelize.query(
      "SELECT question_id FROM questions WHERE set_id = :setId",
      { replacements: { setId: questionSet.set_id } }
    );

    await queryInterface.bulkInsert('game_sessions', [
      {
        set_id: questionSet.set_id,
        host_id: host.user_id,
        join_pin: '100001',
        status: 'CLOSED',
        started_at: new Date(now.getTime() - 60 * 60 * 1000),
        ended_at: new Date(now.getTime() - 30 * 60 * 1000),
        max_players: 20,
        created_at: now,
      },
    ], {});
    const [[session]] = await queryInterface.sequelize.query(
      "SELECT session_id FROM game_sessions WHERE join_pin = '100001'"
    );

    const [accounts] = await queryInterface.sequelize.query(
      `SELECT user_id, school_id FROM users
       WHERE school_id IN ('2099-0001', '2099-0002', '2099-0004')
       ORDER BY school_id`
    );
    const [alex, sam, jordan] = accounts;
    await queryInterface.bulkInsert('players', [
      { session_id: session.session_id, user_id: alex.user_id, nickname: 'Alex', score: 150, last_seen_at: now, created_at: now },
      { session_id: session.session_id, user_id: sam.user_id, nickname: 'Sam', score: 150, last_seen_at: now, created_at: now },
      { session_id: session.session_id, user_id: jordan.user_id, nickname: 'Jordan', score: 120, last_seen_at: now, created_at: now },
    ], {});
    const players = await queryInterface.sequelize.query(
      `SELECT player_id FROM players
       WHERE session_id = :sessionId
       ORDER BY player_id`,
      { replacements: { sessionId: session.session_id } }
    );
    await queryInterface.bulkInsert('answers', players[0].map(({ player_id }) => ({
      player_id,
      question_id: question.question_id,
      answer_text: 'Matching tiles',
      is_correct: true,
      created_at: now,
    })), {});
  },

  async down(queryInterface) {
    const [[session]] = await queryInterface.sequelize.query(
      "SELECT session_id FROM game_sessions WHERE join_pin = '100001'"
    );
    if (session) {
      const players = await queryInterface.sequelize.query(
        'SELECT player_id FROM players WHERE session_id = :sessionId',
        { replacements: { sessionId: session.session_id } }
      );
      if (players[0].length) {
        await queryInterface.bulkDelete('answers', {
          player_id: players[0].map(({ player_id }) => player_id),
        }, {});
      }
      await queryInterface.bulkDelete('players', { session_id: session.session_id }, {});
      await queryInterface.bulkDelete('game_sessions', { session_id: session.session_id }, {});
    }
    const [[questionSet]] = await queryInterface.sequelize.query(
      "SELECT set_id FROM question_sets WHERE title = 'Tile Quest Demo'"
    );
    if (questionSet) {
      await queryInterface.bulkDelete('questions', { set_id: questionSet.set_id }, {});
      await queryInterface.bulkDelete('question_sets', { set_id: questionSet.set_id }, {});
    }
    await queryInterface.bulkDelete('users', {
      school_id: ['2099-0001', '2099-0002', '2099-0004'],
    }, {});
  },
};
