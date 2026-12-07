'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const targetTable = tables.includes('players')
      ? 'players'
      : tables.includes('users')
        ? 'users'
        : null;

    if (!targetTable) return;

    const cols = await queryInterface.describeTable(targetTable);

    if (cols.school_id) {
      await queryInterface.bulkInsert(targetTable, [{
        school_id: 'S002',
        full_name: 'Demo Player',
        email: 'demo.player@example.com',
        role: 'PLAYER',
        createdAt: new Date(),
        updatedAt: new Date()
      }], {});
    } else {
      await queryInterface.bulkInsert(targetTable, [{
        player_name: 'Demo_Player',
        ...(cols.email ? { email: 'demo.player@example.com' } : {}),
        createdAt: new Date(),
        updatedAt: new Date()
      }], {});
    }
  },

  async down(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const targetTable = tables.includes('players')
      ? 'players'
      : tables.includes('users')
        ? 'users'
        : null;

    if (!targetTable) return;

    const cols = await queryInterface.describeTable(targetTable);

    if (cols.school_id) {
      await queryInterface.bulkDelete(targetTable, { school_id: 'S002' }, {});
    } else {
      await queryInterface.bulkDelete(targetTable, { player_name: 'Demo_Player' }, {});
    }
  }
};