jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
}));
jest.mock('../../src/repositories/gameplay.repository', () => ({
  countQuestions: jest.fn(),
}));

const sessionRepository = require('../../src/repositories/session.repository');
const questionSetRepository = require('../../src/repositories/question-set.repository');
const gameplayRepository = require('../../src/repositories/gameplay.repository');
const sessionService = require('../../src/services/session.service');

const host = { user_id: 2, role: 'HOST' };
const runningSession = {
  session_id: 12,
  host_id: host.user_id,
  set_id: 4,
  status: 'RUNNING',
  current_position: 1,
};

beforeEach(() => {
  jest.clearAllMocks();
});

test('a host advances only to the next existing question and resets its timer', async () => {
  questionSetRepository.findById.mockResolvedValue({ set_id: 4, host_id: host.user_id, is_public: false });
  sessionRepository.findByCode.mockResolvedValue(runningSession);
  gameplayRepository.countQuestions.mockResolvedValue(2);
  sessionRepository.update.mockImplementation(async (session, changes) => ({ ...session, ...changes }));

  const updated = await sessionService.changeStatus('123456', { current_position: 2 }, host);

  expect(updated.current_position).toBe(2);
  expect(updated.question_started_at).toBeInstanceOf(Date);
  expect(sessionRepository.update).toHaveBeenCalledWith(runningSession, expect.objectContaining({
    current_position: 2,
    question_started_at: expect.any(Date),
  }));
});

test('a host cannot skip a question', async () => {
  sessionRepository.findByCode.mockResolvedValue(runningSession);

  await expect(sessionService.changeStatus('123456', { current_position: 3 }, host)).rejects.toMatchObject({
    status: 409,
    code: 'NOT_NEXT_QUESTION',
  });
  expect(gameplayRepository.countQuestions).not.toHaveBeenCalled();
  expect(sessionRepository.update).not.toHaveBeenCalled();
});

test("a host cannot use another host's private question set", async () => {
  questionSetRepository.findById.mockResolvedValue({ set_id: 4, host_id: 9, is_public: false });

  await expect(sessionService.create(4, host)).rejects.toMatchObject({
    status: 403,
    code: 'FORBIDDEN',
  });
  expect(sessionRepository.create).not.toHaveBeenCalled();
});
