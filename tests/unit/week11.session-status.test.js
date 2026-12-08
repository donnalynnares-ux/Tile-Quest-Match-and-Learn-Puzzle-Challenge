jest.mock('../../src/repositories/session.repository', () => ({
  withTransaction: jest.fn(),
  findByCode: jest.fn(),
  update: jest.fn(),
}));

jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
}));

const sessionRepository = require('../../src/repositories/session.repository');
const sessionService = require('../../src/services/session.service');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const host = { user_id: 5, role: 'HOST' };
const session = { session_id: 4, host_id: 5, status: 'LOBBY' };

beforeEach(() => {
  jest.clearAllMocks();
  sessionRepository.withTransaction.mockImplementation((work) => work(transaction));
  sessionRepository.findByCode.mockResolvedValue(session);
  sessionRepository.update.mockImplementation((_record, changes) => ({
    ...session,
    ...changes,
  }));
});

test('the owning host can start the game and the service locks the session row', async () => {
  const result = await sessionService.changeStatus('123456', 'RUNNING', host);

  expect(result.status).toBe('RUNNING');
  expect(result.started_at).toBeInstanceOf(Date);
  expect(sessionRepository.findByCode).toHaveBeenCalledWith('123456', {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
});

test('another host cannot change the session status', async () => {
  await expect(
    sessionService.changeStatus('123456', 'RUNNING', { user_id: 6, role: 'HOST' })
  ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  expect(sessionRepository.update).not.toHaveBeenCalled();
});

test('status transitions outside the allowed lifecycle conflict', async () => {
  sessionRepository.findByCode.mockResolvedValue({ ...session, status: 'RUNNING' });

  await expect(sessionService.changeStatus('123456', 'RUNNING', host)).rejects.toMatchObject({
    status: 409,
    code: 'INVALID_STATUS_CHANGE',
  });
  expect(sessionRepository.update).not.toHaveBeenCalled();
});

