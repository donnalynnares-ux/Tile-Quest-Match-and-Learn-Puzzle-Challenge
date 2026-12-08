'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const [playersWithoutPassword] = await queryInterface.sequelize.query(
      'SELECT player_id FROM "players" WHERE password_hash IS NULL LIMIT 1'
    );
    if (!playersWithoutPassword.length) return;

    const passwordHash = await bcrypt.hash('Password123', 10);
    await queryInterface.bulkUpdate(
      'players',
      { password_hash: passwordHash },
      { password_hash: null }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkUpdate(
      'players',
      { password_hash: null },
      {}
    );
  }
};