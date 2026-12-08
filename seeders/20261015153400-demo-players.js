'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const players = [
      { player_name: 'Alex_Pro', total_score: 150 },
      { player_name: 'Sam_Winner', total_score: 150 },
      { player_name: 'Jordan_P', total_score: 120 },
    ];

    for (const player of players) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT player_id FROM "players" WHERE player_name = :player_name LIMIT 1',
        { replacements: { player_name: player.player_name } }
      );
      if (existing.length) continue;

      await queryInterface.bulkInsert('players', [{
        ...player,
        createdAt: new Date(),
        updatedAt: new Date(),
      }], {});
    }
  },

  async down(queryInterface, Sequelize) {
    // e.g., await queryInterface.bulkDelete('Players', null, {});
  }
};