'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const db = queryInterface.sequelize;
    const tables = await queryInterface.showAllTables();

    // Fetch parent IDs dynamically from lowercase "levels" and "players" tables
    const [levels] = await db.query(
      'SELECT * FROM "levels" WHERE "name" LIKE \'Level 1%\' LIMIT 1;'
    );
    const level1 = levels[0];

    if (!level1) {
      return;
    }

    const levelId = level1.level_id || level1.id;

    const [alexRows] = await db.query('SELECT * FROM "players" WHERE player_name = \'Alex_Pro\';');
    const [samRows] = await db.query('SELECT * FROM "players" WHERE player_name = \'Sam_Winner\';');
    const [jordanRows] = await db.query('SELECT * FROM "players" WHERE player_name = \'Jordan_P\';');

    const alex = alexRows[0];
    const sam = samRows[0];
    const jordan = jordanRows[0];

    // Seed Puzzles only if the table exists
    if (tables.includes('puzzles')) {
      await queryInterface.bulkInsert('puzzles', [
        { level_id: levelId, required_pairs: 6, createdAt: new Date(), updatedAt: new Date() }
      ], {});
    }

    // Seed Questions only if the table exists
    if (tables.includes('questions')) {
      await queryInterface.bulkInsert('questions', [
        {
          level_id: levelId,
          question_text: 'What is the title matching rule?',
          answer: 'Match pairs',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ], {});
    }

    // Seed Game Progresses only if the table exists and players exist
    if (tables.includes('game_progresses')) {
      const gameProgresses = [];
      if (alex) gameProgresses.push({ player_id: alex.player_id || alex.id, level_id: levelId, score: 150, createdAt: new Date(), updatedAt: new Date() });
      if (sam) gameProgresses.push({ player_id: sam.player_id || sam.id, level_id: levelId, score: 150, createdAt: new Date(), updatedAt: new Date() });
      if (jordan) gameProgresses.push({ player_id: jordan.player_id || jordan.id, level_id: levelId, score: 120, createdAt: new Date(), updatedAt: new Date() });

      if (gameProgresses.length > 0) {
        await queryInterface.bulkInsert('game_progresses', gameProgresses, {});
      }
    }
  },

  async down (queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    if (tables.includes('game_progresses')) {
      await queryInterface.bulkDelete('game_progresses', null, {});
    }
    if (tables.includes('questions')) {
      await queryInterface.bulkDelete('questions', null, {});
    }
    if (tables.includes('puzzles')) {
      await queryInterface.bulkDelete('puzzles', null, {});
    }
  }
};