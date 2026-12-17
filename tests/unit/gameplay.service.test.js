jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/gameplay.repository', () => ({
  findSession: jest.fn(),
  findSeat: jest.fn(),
  findQuestionAtPosition: jest.fn(),
  findChoice: jest.fn(),
  createAnswer: jest.fn(),
  listPlayers: jest.fn(),
}));
jest.mock('../../src/services/session.service', () => ({
  findOrFail: jest.fn(),
}));

const { sequelize } = require('../../src/models');
const gameplayRepository = require('../../src/repositories/gameplay.repository');
const gameplayService = require('../../src/services/gameplay.service');

test('scores correct answers using the server-side time limit', () => {
  expect(gameplayService.calculatePoints(true, 0)).toBe(1000);
  expect(gameplayService.calculatePoints(true, 10_000)).toBe(750);
  expect(gameplayService.calculatePoints(true, 20_000)).toBe(500);
  expect(gameplayService.calculatePoints(true, 20_001)).toBe(0);
});

test('wrong answers always score zero', () => {
  expect(gameplayService.calculatePoints(false, 0)).toBe(0);
  expect(gameplayService.calculatePoints(false, 10_000)).toBe(0);
});

test('answering without a seat is refused before a record is written', async () => {
  sequelize.transaction.mockImplementation((callback) => callback({ LOCK: { UPDATE: 'UPDATE' } }));
  gameplayRepository.findSession.mockResolvedValue({
    session_id: 20,
    set_id: 4,
    current_position: 1,
    status: 'RUNNING',
  });
  gameplayRepository.findSeat.mockResolvedValue(null);

  await expect(gameplayService.answer('123456', 3, 5, { user_id: 9 })).rejects.toMatchObject({
    status: 403,
    code: 'FORBIDDEN',
  });
  expect(gameplayRepository.createAnswer).not.toHaveBeenCalled();
});
