'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const passwordHash = await bcrypt.hash('Password123', 10);
    await queryInterface.bulkUpdate(
      'players',
      { password_hash: passwordHash },
      {}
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