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
  create: jest.fn(),
  findForLogin: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
  matches: jest.fn(),
}));
jest.mock('../../src/security/token', () => ({
  issue: jest.fn(),
}));

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const authService = require('../../src/services/auth.service');
const userService = require('../../src/services/user.service');

const admin = { user_id: 1, school_id: '2099-0005', role: 'ADMIN' };

beforeEach(() => {
  jest.clearAllMocks();
  password.hash.mockResolvedValue('bcrypt-hash');
  password.matches.mockResolvedValue(true);
  token.issue.mockReturnValue('signed.jwt.token');
});

test('registration hashes the password and always assigns PLAYER', async () => {
  const data = {
    school_id: '2099-0001',
    full_name: 'Nina Cruz',
    email: 'nina@example.test',
    password: 'Libro-2026',
    role: 'ADMIN',
  };
  const created = { ...data, role: 'PLAYER', password_hash: 'bcrypt-hash' };
  userRepository.create.mockResolvedValue(created);

  await expect(authService.register(data)).resolves.toBe(created);
  expect(password.hash).toHaveBeenCalledWith(data.password);
  expect(userRepository.create).toHaveBeenCalledWith({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    role: 'PLAYER',
    password_hash: 'bcrypt-hash',
  });
});

test('login issues a token for the account after comparing the stored hash', async () => {
  const account = { ...admin, password_hash: 'bcrypt-hash' };
  userRepository.findForLogin.mockResolvedValue(account);

  await expect(authService.login({ school_id: admin.school_id, password: 'secret' })).resolves.toMatchObject({
    token: 'signed.jwt.token',
    token_type: 'Bearer',
    expires_in: expect.any(String),
    account,
  });
  expect(password.matches).toHaveBeenCalledWith('secret', 'bcrypt-hash');
  expect(token.issue).toHaveBeenCalledWith(account);
});

test('unknown school IDs still perform a password comparison', async () => {
  userRepository.findForLogin.mockResolvedValue(null);
  password.matches.mockResolvedValue(false);

  await expect(authService.login({ school_id: '2099-9999', password: 'wrong' })).rejects.toMatchObject({
    status: 401,
    code: 'INVALID_CREDENTIALS',
  });
  expect(password.matches).toHaveBeenCalledWith('wrong', null);
});

test('wrong passwords and unknown IDs use the same public error', async () => {
  userRepository.findForLogin.mockResolvedValue({ password_hash: 'bcrypt-hash' });
  password.matches.mockResolvedValue(false);
  let wrongPasswordError;
  try {
    await authService.login({ school_id: '2099-0001', password: 'wrong' });
  } catch (error) {
    wrongPasswordError = error;
  }

  userRepository.findForLogin.mockResolvedValue(null);
  let unknownAccountError;
  try {
    await authService.login({ school_id: '2099-9999', password: 'wrong' });
  } catch (error) {
    unknownAccountError = error;
  }

  expect(wrongPasswordError).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS', message: expect.any(String) });
  expect(unknownAccountError).toMatchObject({
    status: wrongPasswordError.status,
    code: wrongPasswordError.code,
    message: wrongPasswordError.message,
  });
});

test('an account without a password hash cannot log in', async () => {
  userRepository.findForLogin.mockResolvedValue({ password_hash: null });
  password.matches.mockResolvedValue(false);

  await expect(authService.login({ school_id: '2099-0001', password: 'secret' })).rejects.toMatchObject({
    status: 401,
    code: 'INVALID_CREDENTIALS',
  });
  expect(password.matches).toHaveBeenCalledWith('secret', null);
});

test('user listing delegates to the repository', async () => {
  const accounts = [admin];
  userRepository.findAll.mockResolvedValue(accounts);

  await expect(userService.list()).resolves.toBe(accounts);
});

test('role changes return 404 for an unknown account', async () => {
  userRepository.findById.mockResolvedValue(null);

  await expect(userService.changeRole(42, 'HOST', admin)).rejects.toMatchObject({
    status: 404,
    code: 'USER_NOT_FOUND',
  });
});

test('admins cannot change their own role', async () => {
  userRepository.findById.mockResolvedValue(admin);

  await expect(userService.changeRole(admin.user_id, 'PLAYER', admin)).rejects.toMatchObject({
    status: 409,
    code: 'SELF_ROLE_CHANGE',
  });
  expect(userRepository.update).not.toHaveBeenCalled();
});

test('role changes update another account', async () => {
  const account = { user_id: 2, role: 'PLAYER' };
  userRepository.findById.mockResolvedValue(account);
  userRepository.update.mockResolvedValue({ ...account, role: 'HOST' });

  await expect(userService.changeRole(2, 'HOST', admin)).resolves.toEqual({ ...account, role: 'HOST' });
  expect(userRepository.update).toHaveBeenCalledWith(account, { role: 'HOST' });
});
