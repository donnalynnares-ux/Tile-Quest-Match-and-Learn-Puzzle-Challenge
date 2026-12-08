'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const [existing] = await queryInterface.sequelize.query(
      'SELECT admin_id FROM "Admins" WHERE username = :username LIMIT 1',
      { replacements: { username: 'admin_demo' } }
    );
    if (existing.length) return;

    await queryInterface.bulkInsert('Admins', [{
      username: 'admin_demo',
      password_hash: 'hashed_secret_123',
      role: 'SuperAdmin',
      createdAt: new Date(),
      updatedAt: new Date()
    }], {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Admins', null, {});
  }
};