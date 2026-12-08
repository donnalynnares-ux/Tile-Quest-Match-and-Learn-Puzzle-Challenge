'use strict';

const password = require('../src/security/password');

const DEMO_PASSWORD = 'DemoPass123!';

module.exports = {
  async up(queryInterface) {
    const hash = await password.hash(DEMO_PASSWORD);
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: hash },
      { password_hash: null }
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: null },
      { school_id: ['2099-0001', '2099-0002', '2099-0003', '2099-0004', '2099-0005', '2099-0006'] }
    );
  },
};
