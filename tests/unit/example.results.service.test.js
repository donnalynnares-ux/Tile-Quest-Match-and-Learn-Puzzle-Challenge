// UNIT tests for the ranking rule of Hub Contract rule 7. rankPlayers is a pure
// function: no database, no fakes needed.
jest.mock('../../src/repositories/results.repository', () => ({
  findFinishedGamePlayers: jest.fn(),
}));

const resultsRepository = require('../../src/repositories/results.repository');
const { listFinishedGames, rankPlayers } = require('../../src/services/results.service');

const p = (nickname, score, completed = true) => ({ nickname, score, completed });

test('equal scores share a rank, and the next rank skips', () => {
  const ranked = rankPlayers([p('Rina', 6824), p('Dale', 3900), p('Pao', 3900), p('Ana', 100)]);
  expect(ranked.map((r) => [r.nickname, r.rank])).toEqual([['Rina', 1], ['Dale', 2], ['Pao', 2], ['Ana', 4]]);
});

test('a player who did not complete the game has no rank', () => {
  const ranked = rankPlayers([p('Rina', 100), p('Lia', 9000, false)]);
  expect(ranked.find((r) => r.nickname === 'Lia').rank).toBeNull();
  expect(ranked.find((r) => r.nickname === 'Rina').rank).toBe(1);
});

test('finished game rows are grouped, ranked, and returned in end-time order', async () => {
  const rows = [
    {
      session_code: 200002,
      started_at: '2026-12-17T10:00:00.000Z',
      ended_at: '2026-12-17T10:20:00.000Z',
      school_id: '2099-0001',
      nickname: 'Rina',
      score: '800',
      completed: true,
    },
    {
      session_code: 200002,
      started_at: '2026-12-17T10:00:00.000Z',
      ended_at: '2026-12-17T10:20:00.000Z',
      school_id: '2099-0002',
      nickname: 'Lia',
      score: '0',
      completed: false,
    },
    {
      session_code: 200001,
      started_at: null,
      ended_at: '2026-12-17T09:00:00.000Z',
      school_id: '2099-0003',
      nickname: 'Ana',
      score: '1000',
      completed: true,
    },
  ];
  resultsRepository.findFinishedGamePlayers.mockResolvedValue(rows);

  const games = await listFinishedGames('2026-12-17T00:00:00.000Z');

  expect(resultsRepository.findFinishedGamePlayers).toHaveBeenCalledWith('2026-12-17T00:00:00.000Z');
  expect(games.map((game) => game.session_code)).toEqual(['200001', '200002']);
  expect(games[0].started_at).toBeNull();
  expect(games[1].players.map((player) => player.rank)).toEqual([1, null]);
  expect(games[1].podium).toEqual([{ rank: 1, school_id: '2099-0001', nickname: 'Rina', score: 800 }]);
});
