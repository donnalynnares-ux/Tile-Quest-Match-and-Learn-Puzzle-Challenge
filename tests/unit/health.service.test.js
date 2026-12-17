jest.mock('../../src/repositories/health.repository', () => ({
  ping: jest.fn(),
}));

const healthRepository = require('../../src/repositories/health.repository');
const healthService = require('../../src/services/health.service');

beforeEach(() => {
  jest.clearAllMocks();
});

test('database health is up when the repository responds', async () => {
  healthRepository.ping.mockResolvedValue();

  await expect(healthService.checkDatabase()).resolves.toBe('up');
});

test('database health is down when the repository cannot connect', async () => {
  healthRepository.ping.mockRejectedValue(new Error('connection failed'));

  await expect(healthService.checkDatabase()).resolves.toBe('down');
});
