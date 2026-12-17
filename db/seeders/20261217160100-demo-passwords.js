'use strict';

const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'Aklat-Demo-2026';
const DEMO_SCHOOL_IDS = ['2099-0001', '2099-0002', '2099-0003', '2099-0004', '2099-0005'];

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: passwordHash },
      { school_id: DEMO_SCHOOL_IDS, password_hash: null },
      {}
    );
  },

  async down(queryInterface) {
    const [accounts] = await queryInterface.sequelize.query(
      'SELECT school_id, password_hash FROM users WHERE school_id IN (:schoolIds) AND password_hash IS NOT NULL',
      { replacements: { schoolIds: DEMO_SCHOOL_IDS } }
    );

    for (const account of accounts) {
      if (await bcrypt.compare(DEMO_PASSWORD, account.password_hash)) {
        await queryInterface.bulkUpdate(
          'users',
          { password_hash: null },
          { school_id: account.school_id, password_hash: account.password_hash },
          {}
        );
      }
    }
  },
};
