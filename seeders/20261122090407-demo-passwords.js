'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface, _Sequelize) {
    const hash = await bcrypt.hash('DemoPass123', 10);
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: hash },
      { password_hash: null }
    );
  },

  async down(queryInterface, _Sequelize) {
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: null },
      { password_hash: { [require('sequelize').Op.ne]: null } }
    );
  },
};