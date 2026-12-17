jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
}));
jest.mock('../../src/repositories/question.repository', () => ({
  createWithChoices: jest.fn(),
}));

const questionSetRepository = require('../../src/repositories/question-set.repository');
const questionRepository = require('../../src/repositories/question.repository');
const questionService = require('../../src/services/question.service');

beforeEach(() => {
  jest.clearAllMocks();
  questionSetRepository.findById.mockResolvedValue({ set_id: 7, host_id: 2 });
});

test('question creation rejects multiple correct choices before writing', async () => {
  await expect(questionService.create(7, {
    question_text: 'Which answer is correct?',
    choices: [
      { choice_text: 'First', is_correct: true },
      { choice_text: 'Second', is_correct: true },
    ],
  }, { user_id: 2, role: 'HOST' })).rejects.toMatchObject({
    status: 400,
    code: 'INVALID_CHOICES',
  });

  expect(questionRepository.createWithChoices).not.toHaveBeenCalled();
});
