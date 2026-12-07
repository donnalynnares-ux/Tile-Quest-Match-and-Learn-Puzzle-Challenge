'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('players', 'player_name', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });

    await queryInterface.addColumn('players', 'session_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'game_sessions', key: 'session_id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    });

    await queryInterface.addColumn('players', 'user_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'users', key: 'user_id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    });

    await queryInterface.addColumn('players', 'nickname', {
      type: Sequelize.STRING(24),
      allowNull: true,
    });

    await queryInterface.addColumn('players', 'score', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.addColumn('players', 'last_seen_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addConstraint('players', {
      fields: ['session_id', 'user_id'],
      type: 'unique',
      name: 'uq_one_seat',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint('players', 'uq_one_seat');
    await queryInterface.removeColumn('players', 'last_seen_at');
    await queryInterface.removeColumn('players', 'score');
    await queryInterface.removeColumn('players', 'nickname');
    await queryInterface.removeColumn('players', 'user_id');
    await queryInterface.removeColumn('players', 'session_id');
    await queryInterface.changeColumn('players', 'player_name', {
      type: Sequelize.STRING(100),
      allowNull: false,
    });
  },
};
