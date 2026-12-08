'use strict';

const demoUsers = [
  {
    school_id: '2099-0001',
    full_name: 'Demo Host',
    email: 'demo.host@tilequest.test',
    role: 'HOST',
  },
  {
    school_id: '2099-0002',
    full_name: 'Demo Player One',
    email: 'demo.player.one@tilequest.test',
    role: 'PLAYER',
  },
  {
    school_id: '2099-0003',
    full_name: 'Ben Castro',
    email: 'ben.castro@aklatarena.test',
    role: 'HOST',
  },
  {
    school_id: '2099-0004',
    full_name: 'Demo Player Two',
    email: 'demo.player.two@tilequest.test',
    role: 'PLAYER',
  },
  {
    school_id: '2099-0005',
    full_name: 'Demo Player Three',
    email: 'demo.player.three@tilequest.test',
    role: 'PLAYER',
  },
  {
    school_id: '2099-0006',
    full_name: 'Demo Administrator',
    email: 'demo.admin@tilequest.test',
    role: 'ADMIN',
  },
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      'users',
      demoUsers.map((user) => ({ ...user, created_at: new Date() })),
      { ignoreDuplicates: true }
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      'users',
      { school_id: demoUsers.map((user) => user.school_id) },
      {}
    );
  },
};
