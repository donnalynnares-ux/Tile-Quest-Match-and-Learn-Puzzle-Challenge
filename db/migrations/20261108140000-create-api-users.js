'use strict';

const MIGRATION_COMMENT = 'Created by 20261108140000-create-api-users';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const usersTableExists = tables.some((table) =>
      (typeof table === 'string' ? table : table.tableName) === 'users'
    );

    if (usersTableExists) {
      const columns = await queryInterface.describeTable('users');
      const requiredColumns = ['user_id', 'school_id', 'full_name', 'email', 'role', 'created_at'];
      const missingColumns = requiredColumns.filter((column) => !columns[column]);
      if (missingColumns.length) {
        throw new Error(`The existing users table is missing required columns: ${missingColumns.join(', ')}.`);
      }
      return;
    }

    await queryInterface.createTable('users', {
      user_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      school_id: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
      },
      full_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      role: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'PLAYER',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
    await queryInterface.sequelize.query(
      `COMMENT ON TABLE "users" IS '${MIGRATION_COMMENT}'`
    );
  },

  async down(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(
      "SELECT obj_description(to_regclass('users'), 'pg_class') AS comment"
    );
    if (rows[0] && rows[0].comment === MIGRATION_COMMENT) {
      await queryInterface.dropTable('users');
    }
  },
};
