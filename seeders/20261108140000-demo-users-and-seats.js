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

    const [players] = await queryInterface.sequelize.query(
      `SELECT * FROM "players" WHERE ${lookupWhere} LIMIT 1;`
    );
    if (!players.length) {
      await queryInterface.bulkInsert('players', [rowToInsert], {});
    }

    const [savedPlayers] = await queryInterface.sequelize.query(
      `SELECT * FROM "players" WHERE ${lookupWhere} LIMIT 1;`
    );
    const playerId = savedPlayers[0] ? (savedPlayers[0].player_id || savedPlayers[0].id) : 1;

    const seatsTable = tables.includes('Seats')
      ? 'Seats'
      : tables.includes('seats')
        ? 'seats'
        : null;

    if (seatsTable) {
      const seatCols = await queryInterface.describeTable(seatsTable);
      const fkCol = seatCols.player_id ? 'player_id' : 'user_id';
      let seatUserId = playerId;
      if (fkCol === 'user_id') {
        const [users] = await queryInterface.sequelize.query(
          'SELECT user_id FROM "users" WHERE school_id = :schoolId LIMIT 1',
          { replacements: { schoolId: '2099-0003' } }
        );
        if (users.length) seatUserId = users[0].user_id;
      }

      const [seats] = await queryInterface.sequelize.query(
        `SELECT id FROM "${seatsTable}" WHERE game = :game AND "${fkCol}" = :userId LIMIT 1`,
        { replacements: { game: 'Tournament 1', userId: seatUserId } }
      );
      if (!seats.length) {
        await queryInterface.bulkInsert(seatsTable, [{
          game: 'Tournament 1',
          [fkCol]: seatUserId,
          createdAt: new Date(),
          updatedAt: new Date()
        }], {});
      }
    }
  },

  async down(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const playerCols = await queryInterface.describeTable('players');

    if (playerCols.school_id) {
      await queryInterface.bulkDelete('players', { school_id: 'S001' }, {});
    } else {
      await queryInterface.bulkDelete('players', { player_name: 'Donnalyn Nares' }, {});
    }

    const seatsTable = tables.includes('Seats')
      ? 'Seats'
      : tables.includes('seats')
        ? 'seats'
        : null;
    if (seatsTable) {
      const [users] = await queryInterface.sequelize.query(
        'SELECT user_id FROM "users" WHERE school_id = :schoolId LIMIT 1',
        { replacements: { schoolId: '2099-0003' } }
      );
      if (users.length) {
        await queryInterface.bulkDelete(seatsTable, {
          game: 'Tournament 1',
          user_id: users[0].user_id,
        }, {});
      }
    }
  }
};