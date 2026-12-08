'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const levels = [
      {
        name: 'Level 1 - Easy',
        description: 'Easy starter level',
      },
      {
        name: 'Level 2 - Medium',
        description: 'Medium challenge level',
      },
    ];

    for (const level of levels) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM "levels" WHERE name = :name LIMIT 1',
        { replacements: { name: level.name } }
      );
      if (existing.length) continue;

      await queryInterface.bulkInsert('levels', [{
        ...level,
        createdAt: new Date(),
        updatedAt: new Date(),
      }], {});
    }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('levels', null, {});
  },
};