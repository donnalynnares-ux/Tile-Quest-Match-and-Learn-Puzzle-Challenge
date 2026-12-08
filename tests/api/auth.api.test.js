'use strict';

const bcrypt = require('bcryptjs');
const { app, request, bearer } = require('../setup/helpers');
const { User, sequelize } = require('../../src/models');

const demoPassword = 'DemoPass123!';
const testAccount = {
  school_id: '2099-9001',
  full_name: 'Week Twelve Player',
  email: 'week12.player@tilequest.test',
  password: 'PlayerPass123',
};

afterAll(() => sequelize.close());

describe('account authentication and roles', () => {
  test('register ignores a submitted role and never returns the stored bcrypt hash', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...testAccount, role: 'ADMIN' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('PLAYER');
    expect(response.body.user).not.toHaveProperty('password_hash');

    const stored = await User.scope('withPassword').findOne({
      where: { school_id: testAccount.school_id },
    });
    expect(stored.password_hash).toHaveLength(60);
    expect(await bcrypt.getRounds(stored.password_hash)).toBe(10);
  });

  test('duplicate school IDs and emails map to their specific conflicts', async () => {
    const duplicateSchool = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...testAccount, email: 'other@tilequest.test' });
    expect(duplicateSchool.status).toBe(409);
    expect(duplicateSchool.body.error.code).toBe('SCHOOL_ID_TAKEN');

    const duplicateEmail = await request(app)
      .post('/api/v1/auth/register')
      .send({
        ...testAccount,
        school_id: '2099-9002',
      });
    expect(duplicateEmail.status).toBe(409);
    expect(duplicateEmail.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('wrong password and unknown school ID return identical credentials errors', async () => {
    const wrongPassword = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: testAccount.school_id, password: 'WrongPass123' });
    const unknownAccount = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '2099-9999', password: 'WrongPass123' });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body).toEqual({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid school ID or password',
      },
    });
    expect(unknownAccount.status).toBe(401);
    expect(unknownAccount.body).toEqual(wrongPassword.body);
  });

  test('login, /me, absent tokens, tampered tokens, and the legacy header behave securely', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '2099-0002', password: demoPassword });

    expect(login.status).toBe(200);
    expect(login.body.token_type).toBe('Bearer');
    expect(login.body.expires_in).toBeGreaterThan(0);
    expect(login.body.user).not.toHaveProperty('password_hash');

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.school_id).toBe('2099-0002');
    expect(me.body.user).not.toHaveProperty('password_hash');

    const missing = await request(app).get('/api/v1/auth/me');
    expect(missing.status).toBe(401);

    const parts = login.body.token.split('.');
    parts[2] = `${parts[2][0] === 'a' ? 'b' : 'a'}${parts[2].slice(1)}`;
    const tampered = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${parts.join('.')}`);
    expect(tampered.status).toBe(401);

    const legacyHeader = await request(app)
      .get('/api/v1/auth/me')
      .set('X-Demo-User', '2099-0001');
    expect(legacyHeader.status).toBe(401);
  });

  test('admins can list and promote users but cannot change their own role', async () => {
    const playerToken = await bearer('2099-0002');
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '2099-0006', password: demoPassword });
    const adminToken = `Bearer ${adminLogin.body.token}`;

    const playerList = await request(app)
      .get('/api/v1/users')
      .set('Authorization', playerToken);
    expect(playerList.status).toBe(403);

    const invalidPlayerPatch = await request(app)
      .patch('/api/v1/users/not-an-id/role')
      .set('Authorization', playerToken)
      .send({ role: 'NOPE' });
    expect(invalidPlayerPatch.status).toBe(403);

    const adminList = await request(app)
      .get('/api/v1/users')
      .set('Authorization', adminToken);
    expect(adminList.status).toBe(200);
    expect(Array.isArray(adminList.body.users)).toBe(true);
    expect(adminList.body.users.every((user) => !('password_hash' in user))).toBe(true);

    const promote = await request(app)
      .patch(`/api/v1/users/${adminList.body.users.find((user) => user.school_id === testAccount.school_id).user_id}/role`)
      .set('Authorization', adminToken)
      .send({ role: 'HOST' });
    expect(promote.status).toBe(200);
    expect(promote.body.user.role).toBe('HOST');
    expect(promote.body.user).not.toHaveProperty('password_hash');

    const selfChange = await request(app)
      .patch(`/api/v1/users/${adminLogin.body.user.user_id}/role`)
      .set('Authorization', adminToken)
      .send({ role: 'PLAYER' });
    expect(selfChange.status).toBe(409);
    expect(selfChange.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
  });

  test('registration and login reject non-text values and weak passwords', async () => {
    const weak = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...testAccount, school_id: '2099-9003', password: 'weak' });
    expect(weak.status).toBe(400);

    const objectPassword = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '2099-0002', password: { value: demoPassword } });
    expect(objectPassword.status).toBe(400);

    const arraySchoolId = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: ['2099-0002'], password: demoPassword });
    expect(arraySchoolId.status).toBe(400);
  });
});
