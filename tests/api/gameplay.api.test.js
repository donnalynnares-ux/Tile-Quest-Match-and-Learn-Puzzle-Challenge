const { app, request, bearer } = require('../setup/helpers');
const { sequelize, GameSession, QuestionSet } = require('../../src/models');

let sessionId;
let setId;

afterAll(async () => {
  try {
    if (sessionId) await GameSession.destroy({ where: { session_id: sessionId } });
    if (setId) await QuestionSet.destroy({ where: { set_id: setId } });
  } finally {
    await sequelize.close();
  }
});

test('gameplay question routes require authentication', async () => {
  const res = await request(app).get('/api/v1/sessions/123456/question');

  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});

test('a session plays its own deck, scores answers once, and reports only all-correct completion', async () => {
  const host = await bearer('2099-0003');
  const playerOne = await bearer('2099-0001');
  const playerTwo = await bearer('2099-0002');
  const playerThree = await bearer('2099-0004');
  const since = new Date(Date.now() - 1000).toISOString();

  const setResponse = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title: `Gameplay API test ${Date.now()}`, subject: 'Testing', is_public: true });
  expect(setResponse.status).toBe(201);
  setId = setResponse.body.id;

  const createQuestion = async (text, correct, incorrect) => {
    const response = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', host)
      .send({
        question_text: text,
        choices: [
          { choice_text: correct, is_correct: true },
          { choice_text: incorrect, is_correct: false },
        ],
      });
    expect(response.status).toBe(201);
    return {
      id: response.body.id,
      correctChoiceId: response.body.choices.find((choice) => choice.is_correct).id,
      incorrectChoiceId: response.body.choices.find((choice) => !choice.is_correct).id,
    };
  };
  const firstQuestion = await createQuestion('First gameplay question?', 'First correct', 'First wrong');
  const secondQuestion = await createQuestion('Second gameplay question?', 'Second correct', 'Second wrong');

  const sessionResponse = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ set_id: setId });
  expect(sessionResponse.status).toBe(201);
  sessionId = sessionResponse.body.session_id;
  const code = sessionResponse.body.code;
  let missingCode;
  do {
    missingCode = String(Math.floor(100000 + Math.random() * 900000));
  } while (await GameSession.findOne({ where: { join_pin: missingCode } }));
  const missingSession = await request(app)
    .get(`/api/v1/sessions/${missingCode}/question`)
    .set('Authorization', playerOne);
  expect(missingSession.status).toBe(404);
  expect(missingSession.body.error.code).toBe('SESSION_NOT_FOUND');

  expect((await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', playerOne).send({ nickname: 'Player One' })).status).toBe(201);
  expect((await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', playerTwo).send({ nickname: 'Player Two' })).status).toBe(201);

  const tiedLeaderboard = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);
  expect(tiedLeaderboard.body.map((player) => player.rank)).toEqual([1, 1]);

  const answerBeforeStart = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send({ question_id: firstQuestion.id, choice_id: firstQuestion.correctChoiceId });
  expect(answerBeforeStart.status).toBe(409);
  expect(answerBeforeStart.body.error.code).toBe('GAME_NOT_RUNNING');

  const started = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ status: 'RUNNING' });
  expect(started.status).toBe(200);
  expect(started.body.current_position).toBe(1);
  const runningSession = await GameSession.findByPk(sessionId);
  expect(runningSession.question_started_at).toBeInstanceOf(Date);

  const skipped = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ current_position: 3 });
  expect(skipped.status).toBe(409);
  expect(skipped.body.error.code).toBe('NOT_NEXT_QUESTION');

  const visibleQuestion = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', playerOne);
  expect(visibleQuestion.status).toBe(200);
  expect(visibleQuestion.body.question_id).toBe(firstQuestion.id);
  expect(visibleQuestion.body).not.toHaveProperty('answer');
  expect(visibleQuestion.body.choices[0]).not.toHaveProperty('is_correct');

  const unseatedAnswer = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerThree)
    .send({ question_id: secondQuestion.id, choice_id: secondQuestion.correctChoiceId });
  expect(unseatedAnswer.status).toBe(403);
  expect(unseatedAnswer.body.error.code).toBe('FORBIDDEN');

  const forgedScore = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send({ question_id: firstQuestion.id, choice_id: firstQuestion.correctChoiceId, points: 9999 });
  expect(forgedScore.status).toBe(400);
  expect(forgedScore.body.error.code).toBe('VALIDATION_FAILED');

  const wrongQuestion = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send({ question_id: secondQuestion.id, choice_id: secondQuestion.correctChoiceId });
  expect(wrongQuestion.status).toBe(409);
  expect(wrongQuestion.body.error.code).toBe('NOT_CURRENT_QUESTION');

  const wrongChoice = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send({ question_id: firstQuestion.id, choice_id: secondQuestion.correctChoiceId });
  expect(wrongChoice.status).toBe(400);
  expect(wrongChoice.body.error.code).toBe('CHOICE_NOT_IN_QUESTION');

  const correctFirst = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send({ question_id: firstQuestion.id, choice_id: firstQuestion.correctChoiceId });
  expect(correctFirst.status).toBe(201);
  expect(correctFirst.body.is_correct).toBe(true);
  expect(correctFirst.body.points_awarded).toBeGreaterThan(0);
  expect(correctFirst.body.score).toBe(correctFirst.body.points_awarded);

  const duplicate = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send({ question_id: firstQuestion.id, choice_id: firstQuestion.correctChoiceId });
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('QUESTION_ALREADY_ANSWERED');

  const incorrectFirst = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerTwo)
    .send({ question_id: firstQuestion.id, choice_id: firstQuestion.incorrectChoiceId });
  expect(incorrectFirst.status).toBe(201);
  expect(incorrectFirst.body).toMatchObject({ is_correct: false, points_awarded: 0 });

  const advance = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ current_position: 2 });
  expect(advance.status).toBe(200);
  expect(advance.body.current_position).toBe(2);

  const secondVisibleQuestion = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', playerTwo);
  expect(secondVisibleQuestion.status).toBe(200);
  expect(secondVisibleQuestion.body.question_id).toBe(secondQuestion.id);

  const secondAnswers = await Promise.all([
    request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', playerOne)
      .send({ question_id: secondQuestion.id, choice_id: secondQuestion.correctChoiceId }),
    request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', playerTwo)
      .send({ question_id: secondQuestion.id, choice_id: secondQuestion.correctChoiceId }),
  ]);
  expect(secondAnswers.map((response) => response.status)).toEqual([201, 201]);

  const noMoreQuestions = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ current_position: 3 });
  expect(noMoreQuestions.status).toBe(409);
  expect(noMoreQuestions.body.error.code).toBe('NO_MORE_QUESTIONS');

  const closed = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ status: 'CLOSED' });
  expect(closed.status).toBe(200);

  const leaderboard = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);
  expect(leaderboard.status).toBe(200);
  expect(leaderboard.body.map((player) => player.nickname)).toEqual(['Player One', 'Player Two']);

  const results = await request(app)
    .get(`/api/v1/results?since=${encodeURIComponent(since)}`)
    .set('X-Hub-Key', process.env.HUB_API_KEY);
  expect(results.status).toBe(200);
  const game = results.body.results.find((result) => result.session_code === code);
  expect(game.players.find((player) => player.nickname === 'Player One').completed).toBe(true);
  expect(game.players.find((player) => player.nickname === 'Player Two').completed).toBe(false);
});
