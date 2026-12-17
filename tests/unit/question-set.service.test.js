jest.mock('../../src/repositories/question-set.repository', () => ({
  findAndCountAll: jest.fn(),
  findAllAndCountByHost: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

const questionSetRepository = require('../../src/repositories/question-set.repository');
const questionSetService = require('../../src/services/question-set.service');

beforeEach(() => {
  jest.clearAllMocks();
});

test('hosts list only their own question sets with pagination options', async () => {
  const result = { rows: [{ set_id: 2 }], count: 1 };
  questionSetRepository.findAllAndCountByHost.mockResolvedValue(result);

  await expect(questionSetService.list(
    { user_id: 8, role: 'HOST' },
    { page: 2, limit: 5, sort: 'title', order: 'desc' }
  )).resolves.toEqual({ rows: result.rows, total: 1 });

  expect(questionSetRepository.findAllAndCountByHost).toHaveBeenCalledWith(8, expect.objectContaining({
    limit: 5,
    offset: 5,
    sort: 'title',
    order: 'desc',
  }));
  expect(questionSetRepository.findAndCountAll).not.toHaveBeenCalled();
});

test('admins use the all-question-sets repository query', async () => {
  const result = { rows: [], count: 0 };
  questionSetRepository.findAndCountAll.mockResolvedValue(result);

  await expect(questionSetService.list({ user_id: 1, role: 'ADMIN' })).resolves.toEqual({
    rows: [],
    total: 0,
  });
  expect(questionSetRepository.findAndCountAll).toHaveBeenCalled();
  expect(questionSetRepository.findAllAndCountByHost).not.toHaveBeenCalled();
});

test('a different host cannot read a private question set', async () => {
  questionSetRepository.findById.mockResolvedValue({
    set_id: 2,
    host_id: 7,
    is_public: false,
  });

  await expect(questionSetService.get(2, { user_id: 8, role: 'HOST' })).rejects.toMatchObject({
    status: 403,
    code: 'FORBIDDEN',
  });
});
