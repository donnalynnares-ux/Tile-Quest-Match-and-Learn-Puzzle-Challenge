process.env.DB_HOST ||= 'localhost';
process.env.DB_PORT ||= '5432';
process.env.DB_NAME ||= 'tile_quest_test';
process.env.DB_USER ||= 'postgres';
process.env.DB_PASSWORD ||= 'postgres';
process.env.HUB_API_KEY ||= 'test-hub-key';
process.env.JWT_SECRET ||= 'test-secret-that-is-only-used-for-automated-tests-12345678901234567890';
process.env.JWT_EXPIRES_IN ||= '1h';
process.env.CORS_ORIGINS ||= 'http://localhost:5173';

jest.mock('../../src/repositories/user.repository', () => ({
  findById: jest.fn(),
}));
jest.mock('../../src/services/auth.service', () => ({
  register: jest.fn(),
  login: jest.fn(),
}));
jest.mock('../../src/services/user.service', () => ({
  list: jest.fn(),
  changeRole: jest.fn(),
}));

const app = require('../../src/app');
const request = require('supertest');
const userRepository = require('../../src/repositories/user.repository');
const authService = require('../../src/services/auth.service');
const userService = require('../../src/services/user.service');
const token = require('../../src/security/token');

const accounts = {
  1: { user_id: 1, school_id: '2099-0005', full_name: 'Admin Demo', email: 'admin@example.test', role: 'ADMIN' },
  2: { user_id: 2, school_id: '2099-0001', full_name: 'Player Demo', email: 'player@example.test', role: 'PLAYER' },
  3: { user_id: 3, school_id: '2099-0003', full_name: 'Host Demo', email: 'host@example.test', role: 'HOST' },
};

function authHeader(account) {
  return `Bearer ${token.issue(account)}`;
}

beforeEach(() => {
  jest.clearAllMocks();
  userRepository.findById.mockImplementation(async (id) => accounts[id] || null);
  authService.register.mockImplementation(async (data) => ({
    user_id: 8,
    ...data,
    role: 'PLAYER',
    password_hash: '$2b$10$not-returned',
  }));
  authService.login.mockImplementation(async ({ school_id }) => {
    const account = Object.values(accounts).find((user) => user.school_id === school_id) || accounts[2];
    return {
      token: token.issue(account),
      token_type: 'Bearer',
      expires_in: '1h',
      account: { ...account, password_hash: '$2b$10$not-returned' },
    };
  });
  userService.list.mockResolvedValue(Object.values(accounts).map((account) => ({
    ...account,
    password_hash: '$2b$10$not-returned',
  })));
  userService.changeRole.mockImplementation(async (id, role) => ({ ...accounts[id], role }));
});

test('register returns a safe PLAYER object and drops body-supplied role', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({
    school_id: '2099-1234',
    full_name: 'Nina Cruz',
    email: 'nina@example.test',
    password: 'Libro-2026',
    role: 'ADMIN',
  });

  expect(res.status).toBe(201);
  expect(authService.register).toHaveBeenCalledWith({
    school_id: '2099-1234',
    full_name: 'Nina Cruz',
    email: 'nina@example.test',
    password: 'Libro-2026',
  });
  expect(res.body.user.role).toBe('PLAYER');
  expect(res.text).not.toMatch(/password_hash|Libro-2026/);
});

test.each([
  [{ school_id: 'bad-id', full_name: 'Nina Cruz', email: 'nina@example.test', password: 'Libro-2026' }],
  [{ school_id: '2099-1234', full_name: 'N', email: 'nina@example.test', password: 'Libro-2026' }],
  [{ school_id: '2099-1234', full_name: 'Nina Cruz', email: 'not-an-email', password: 'Libro-2026' }],
  [{ school_id: '2099-1234', full_name: 'Nina Cruz', email: 'nina@example.test', password: 'short1' }],
  [{ school_id: '2099-1234', full_name: 'Nina Cruz', email: 'nina@example.test', password: 'NoDigitsHere' }],
])('registration rejects invalid fields: %j', async (body) => {
  const res = await request(app).post('/api/v1/auth/register').send(body);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
  expect(authService.register).not.toHaveBeenCalled();
});

test('login returns a bearer token without credentials or hashes', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({
    school_id: '2099-0001',
    password: 'Aklat-Demo-2026',
  });

  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ token_type: 'Bearer', expires_in: '1h', user: { role: 'PLAYER' } });
  expect(res.text).not.toMatch(/password_hash|Aklat-Demo/);
});

test.each([
  [{ school_id: 1234, password: 'Aklat-Demo-2026' }],
  [{ school_id: '2099-0001', password: 1234 }],
  [{ school_id: '2099-0001' }],
])('login rejects fields that are missing or not text: %j', async (body) => {
  const res = await request(app).post('/api/v1/auth/login').send(body);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
  expect(authService.login).not.toHaveBeenCalled();
});

test('GET /auth/me returns the current database account without its hash', async () => {
  const res = await request(app).get('/api/v1/auth/me').set('Authorization', authHeader(accounts[1]));

  expect(res.status).toBe(200);
  expect(res.body.user).toMatchObject({ school_id: '2099-0005', role: 'ADMIN' });
  expect(res.text).not.toContain('password_hash');
});

test.each([
  [undefined, 'no token'],
  ['Bearer damaged.token.value', 'invalid token'],
  ['Bearer one two', 'malformed token'],
  ['Basic ignored', 'wrong scheme'],
])('GET /auth/me rejects %s (%s)', async (header) => {
  let call = request(app).get('/api/v1/auth/me');
  if (header) call = call.set('Authorization', header);

  const res = await call;
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe(header ? 'INVALID_TOKEN' : 'AUTH_REQUIRED');
});

test('GET /auth/me rejects the old demo-user header', async () => {
  const res = await request(app).get('/api/v1/auth/me').set('X-Demo-User', '2099-0001');

  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});

test('a PLAYER cannot list accounts', async () => {
  const res = await request(app).get('/api/v1/users').set('Authorization', authHeader(accounts[2]));

  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(userService.list).not.toHaveBeenCalled();
});

test('GET /users uses the current database role instead of the token role', async () => {
  userRepository.findById.mockResolvedValue({ ...accounts[1], role: 'PLAYER' });
  const res = await request(app).get('/api/v1/users').set('Authorization', authHeader(accounts[1]));

  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(userService.list).not.toHaveBeenCalled();
});

test('GET /users is available to an admin and returns sanitized accounts', async () => {
  const res = await request(app).get('/api/v1/users').set('Authorization', authHeader(accounts[1]));

  expect(res.status).toBe(200);
  expect(res.body.users).toHaveLength(3);
  expect(res.text).not.toContain('password_hash');
});

test('an admin can promote another user to HOST', async () => {
  const res = await request(app)
    .patch('/api/v1/users/2/role')
    .set('Authorization', authHeader(accounts[1]))
    .send({ role: 'HOST' });

  expect(res.status).toBe(200);
  expect(userService.changeRole).toHaveBeenCalledWith(2, 'HOST', expect.objectContaining({ user_id: 1 }));
});

test('a non-admin is rejected before invalid role data is validated', async () => {
  const res = await request(app)
    .patch('/api/v1/users/nope/role')
    .set('Authorization', authHeader(accounts[2]))
    .send({ role: 'ROOT' });

  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(userService.changeRole).not.toHaveBeenCalled();
});

test('role updates reject unsupported roles', async () => {
  const res = await request(app)
    .patch('/api/v1/users/2/role')
    .set('Authorization', authHeader(accounts[1]))
    .send({ role: 'ROOT' });

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
  expect(userService.changeRole).not.toHaveBeenCalled();
});
