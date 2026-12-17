'use strict';

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('users', [{
      school_id: '2099-0005',
      full_name: 'Demo Administrator',
      email: 'demo.admin@aklatarena.test',
      role: 'ADMIN',
      created_at: now,
    }], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { school_id: '2099-0005' }, {});
  },
};
