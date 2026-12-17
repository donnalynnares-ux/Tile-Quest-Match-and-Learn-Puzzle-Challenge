jest.mock('../../src/repositories/user.repository', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
}));

const userRepository = require('../../src/repositories/user.repository');
const userService = require('../../src/services/user.service');

const admin = { user_id: 1, school_id: '2099-0005', role: 'ADMIN' };

beforeEach(() => {
  jest.clearAllMocks();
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
