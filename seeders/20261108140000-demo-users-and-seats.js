'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const playerCols = await queryInterface.describeTable('players');

    let rowToInsert;
    let lookupWhere;

    if (playerCols.school_id) {
      rowToInsert = {
        school_id: 'S001',
        full_name: 'Donnalyn Nares',
        email: 'donnalyn@example.com',
        role: 'PLAYER',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      lookupWhere = `"school_id" = 'S001'`;
    } else {
      rowToInsert = {
        player_name: 'Donnalyn Nares',
        ...(playerCols.email ? { email: 'donnalyn@example.com' } : {}),
        createdAt: new Date(),
        updatedAt: new Date()
      };
      lookupWhere = `"player_name" = 'Donnalyn Nares'`;
    }

    await queryInterface.bulkInsert('players', [rowToInsert], { ignoreDuplicates: true });

    const [players] = await queryInterface.sequelize.query(
      `SELECT * FROM "players" WHERE ${lookupWhere} LIMIT 1;`
    );
    const playerId = players[0] ? (players[0].player_id || players[0].id) : 1;

    const seatsTable = tables.includes('Seats')
      ? 'Seats'
      : tables.includes('seats')
        ? 'seats'
        : null;

    if (seatsTable) {
      const seatCols = await queryInterface.describeTable(seatsTable);
      const fkCol = seatCols.player_id ? 'player_id' : 'user_id';
      await queryInterface.bulkInsert(seatsTable, [{
        game: 'Tournament 1',
        [fkCol]: playerId,
        createdAt: new Date(),
        updatedAt: new Date()
      }], { ignoreDuplicates: true });
    }
  },

  async down(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const playerCols = await queryInterface.describeTable('players');

    if (tables.includes('Seats')) {
      await queryInterface.bulkDelete('Seats', null, {});
    } else if (tables.includes('seats')) {
      await queryInterface.bulkDelete('seats', null, {});
    }

    if (playerCols.school_id) {
      await queryInterface.bulkDelete('players', { school_id: 'S001' }, {});
    } else {
      await queryInterface.bulkDelete('players', { player_name: 'Donnalyn Nares' }, {});
    }
  }
};