jest.mock('../../src/repositories/player.repository', () => ({
  findSeat: jest.fn(),
  markSeen: jest.fn(),
  countBySession: jest.fn(),
  create: jest.fn(),
  findAllBySession: jest.fn(),
}));
jest.mock('../../src/services/session.service', () => ({
  findOrFail: jest.fn(),
}));

const playerRepository = require('../../src/repositories/player.repository');
const sessionService = require('../../src/services/session.service');
const playerService = require('../../src/services/player.service');

const session = { session_id: 15, status: 'LOBBY', max_players: 10 };
const user = { user_id: 6 };

beforeEach(() => {
  jest.clearAllMocks();
  sessionService.findOrFail.mockResolvedValue(session);
  playerRepository.findSeat.mockResolvedValue(null);
  playerRepository.countBySession.mockResolvedValue(0);
});

test('an existing player reuses their seat without creating another', async () => {
  const seat = { player_id: 3, user_id: user.user_id };
  playerRepository.findSeat.mockResolvedValue(seat);
  playerRepository.markSeen.mockResolvedValue();

  await expect(playerService.join('123456', 'New nickname', user)).resolves.toEqual({
    session,
    player: seat,
    created: false,
  });
  expect(playerRepository.markSeen).toHaveBeenCalledWith(seat);
  expect(playerRepository.create).not.toHaveBeenCalled();
});

test('a new player is seated while the game is in the lobby', async () => {
  const player = { player_id: 4, nickname: 'New player' };
  playerRepository.create.mockResolvedValue(player);

  await expect(playerService.join('123456', 'New player', user)).resolves.toMatchObject({
    session,
    player,
    created: true,
  });
  expect(playerRepository.countBySession).toHaveBeenCalledWith(session.session_id);
});

test('players cannot join a game after it has started', async () => {
  sessionService.findOrFail.mockResolvedValue({ ...session, status: 'RUNNING' });

  await expect(playerService.join('123456', 'Late player', user)).rejects.toMatchObject({
    status: 409,
    code: 'SESSION_NOT_JOINABLE',
  });
  expect(playerRepository.create).not.toHaveBeenCalled();
});
