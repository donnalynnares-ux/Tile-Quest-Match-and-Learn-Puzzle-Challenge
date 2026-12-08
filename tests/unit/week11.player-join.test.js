jest.mock('../../src/repositories/player.repository', () => ({
  withUserLock: jest.fn(),
  findSeat: jest.fn(),
  findActiveSeatByUser: jest.fn(),
  countBySession: jest.fn(),
  markSeen: jest.fn(),
  create: jest.fn(),
}));

jest.mock('../../src/services/session.service', () => ({
  findOrFail: jest.fn(),
}));

const playerRepository = require('../../src/repositories/player.repository');
const sessionService = require('../../src/services/session.service');
const playerService = require('../../src/services/player.service');
const gameInfo = require('../../src/config/game-info');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const user = { user_id: 7, role: 'PLAYER' };

function makeSession(status = 'LOBBY', sessionId = 12) {
  return { session_id: sessionId, join_pin: '123456', status };
}

beforeEach(() => {
  jest.clearAllMocks();
  playerRepository.withUserLock.mockImplementation((userId, work) =>
    work(transaction, { user_id: userId })
  );
  playerRepository.findSeat.mockResolvedValue(null);
  playerRepository.findActiveSeatByUser.mockResolvedValue(null);
  playerRepository.countBySession.mockResolvedValue(0);
  playerRepository.markSeen.mockResolvedValue(undefined);
  playerRepository.create.mockResolvedValue({
    player_id: 31,
    nickname: 'New Player',
    score: 0,
  });
  sessionService.findOrFail.mockResolvedValue(makeSession());
});

test('first join creates a server-owned seat in the configured capacity', async () => {
  const result = await playerService.join('123456', 'New Player', user);

  expect(result).toMatchObject({ created: true, player: { player_id: 31 } });
  expect(playerRepository.countBySession).toHaveBeenCalledWith(12, { transaction });
  expect(playerRepository.create).toHaveBeenCalledWith(
    expect.objectContaining({ session_id: 12, user_id: 7, nickname: 'New Player' }),
    { transaction }
  );
});

test('rejoining a running game returns the same player without changing seat or score', async () => {
  const originalPlayer = {
    player_id: 18,
    nickname: 'Original Nickname',
    score: 450,
  };
  sessionService.findOrFail.mockResolvedValue(makeSession('RUNNING'));
  playerRepository.findSeat.mockResolvedValue(originalPlayer);

  const result = await playerService.join('123456', 'Replacement Nickname', user);

  expect(result).toEqual({
    session: expect.objectContaining({ status: 'RUNNING' }),
    player: originalPlayer,
    created: false,
  });
  expect(playerRepository.markSeen).toHaveBeenCalledWith(originalPlayer, { transaction });
  expect(playerRepository.create).not.toHaveBeenCalled();
});

test('a player already in another open session gets ALREADY_IN_GAME', async () => {
  playerRepository.findActiveSeatByUser.mockResolvedValue({ session_id: 99 });

  await expect(playerService.join('123456', 'New Player', user)).rejects.toMatchObject({
    status: 409,
    code: 'ALREADY_IN_GAME',
  });
  expect(playerRepository.create).not.toHaveBeenCalled();
});

test('a new player cannot join a running or full session', async () => {
  sessionService.findOrFail.mockResolvedValue(makeSession('RUNNING'));
  await expect(playerService.join('123456', 'New Player', user)).rejects.toMatchObject({
    status: 409,
    code: 'SESSION_NOT_JOINABLE',
  });

  sessionService.findOrFail.mockResolvedValue(makeSession('LOBBY'));
  playerRepository.countBySession.mockResolvedValue(gameInfo.max_players);
  await expect(playerService.join('123456', 'New Player', user)).rejects.toMatchObject({
    status: 409,
    code: 'SESSION_FULL',
  });
  expect(playerRepository.create).not.toHaveBeenCalled();
});

test('a closed session rejects even a returning player', async () => {
  sessionService.findOrFail.mockResolvedValue(makeSession('CLOSED'));
  playerRepository.findSeat.mockResolvedValue({ player_id: 18, score: 450 });

  await expect(playerService.join('123456', 'New Player', user)).rejects.toMatchObject({
    status: 409,
    code: 'SESSION_ENDED',
  });
  expect(playerRepository.markSeen).not.toHaveBeenCalled();
});

