'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('Players', [
      { player_name: 'Alex_Pro', total_score: 150, createdAt: now, updatedAt: now },
      { player_name: 'Sam_Winner', total_score: 150, createdAt: now, updatedAt: now },
      { player_name: 'Jordan_P', total_score: 120, createdAt: now, updatedAt: now },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('Players', {
      player_name: ['Alex_Pro', 'Sam_Winner', 'Jordan_P'],
    }, {});
  }
};