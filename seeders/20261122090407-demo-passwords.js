'use strict';

const bcrypt = require('bcryptjs');

// Write this same password in your README under "Demo accounts".
// Rules: 8 to 72 characters, at least one letter and one number.
const DEMO_PASSWORD = 'ChangeMe123';

module.exports = {
  async up(queryInterface) {
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

    await queryInterface.bulkUpdate(
      'users',
      { password_hash: hash },   // what to set
      { password_hash: null }    // only for rows where it is still empty
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('users', { password_hash: null }, {});
  },
};