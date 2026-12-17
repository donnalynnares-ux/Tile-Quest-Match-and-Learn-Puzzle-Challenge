const fs = require('fs/promises');
const path = require('path');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

let hostHeader;
let playerHeader;
const createdQuestionIds = [];
const uploadedCoverPaths = [];

beforeAll(async () => {
  hostHeader = await bearer('2099-0003');
  playerHeader = await bearer('2099-0001');
});

afterAll(async () => {
  try {
    for (const questionId of createdQuestionIds) {
      const response = await request(app)
        .delete(`/api/v1/question-sets/1/questions/${questionId}`)
        .set('Authorization', hostHeader);
      expect(response.status).toBe(204);
    }

    for (const coverPath of uploadedCoverPaths) {
      await fs.unlink(coverPath);
    }
  } finally {
    await sequelize.close();
  }
});

test('question-set list requires a HOST or ADMIN account', async () => {
  const res = await request(app).get('/api/v1/question-sets');

  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});

test('a PLAYER cannot access the question bank', async () => {
  const res = await request(app)
    .get('/api/v1/question-sets')
    .set('Authorization', playerHeader);

  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('question-set list returns pagination metadata and supports search', async () => {
  const res = await request(app)
    .get('/api/v1/question-sets?page=1&limit=10&sort=title&order=asc&q=tile')
    .set('Authorization', hostHeader);

  expect(res.status).toBe(200);
  expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 1, pages: 1 });
  expect(res.body.data).toHaveLength(1);
  expect(res.body.data[0].title).toContain('Tile');
});

test('question-set list rejects an unsupported sort column', async () => {
  const res = await request(app)
    .get('/api/v1/question-sets?sort=password_hash')
    .set('Authorization', hostHeader);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('question-set lookup returns a coded 404 for an unknown set', async () => {
  const res = await request(app)
    .get('/api/v1/question-sets/999999')
    .set('Authorization', hostHeader);

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('nested question list uses eager-loaded choices', async () => {
  const res = await request(app)
    .get('/api/v1/question-sets/1/questions')
    .set('Authorization', hostHeader);

  expect(res.status).toBe(200);
  expect(res.body.data[0].choices).toHaveLength(3);
  expect(res.body.meta.total).toBe(1);
});

test('nested question create saves choices atomically', async () => {
  const res = await request(app)
    .post('/api/v1/question-sets/1/questions')
    .set('Authorization', hostHeader)
    .send({
      question_text: 'Which tile is the correct match?',
      choices: [
        { choice_text: 'Tile A', is_correct: true },
        { choice_text: 'Tile B', is_correct: false },
      ],
    });

  expect(res.status).toBe(201);
  expect(res.body.answer).toBe('Tile A');
  expect(res.body.choices).toHaveLength(2);
  expect(res.body.choices.filter((choice) => choice.is_correct)).toHaveLength(1);
  expect(res.body.id).toEqual(expect.any(Number));
  createdQuestionIds.push(res.body.id);
});

test('nested question create rejects choices without exactly one correct answer', async () => {
  const res = await request(app)
    .post('/api/v1/question-sets/1/questions')
    .set('Authorization', hostHeader)
    .send({
      question_text: 'Which choice is valid?',
      choices: [
        { choice_text: 'Choice A', is_correct: false },
        { choice_text: 'Choice B', is_correct: false },
      ],
    });

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('nested question update replaces choices and answer', async () => {
  const created = await request(app)
    .post('/api/v1/question-sets/1/questions')
    .set('Authorization', hostHeader)
    .send({
      question_text: 'Updated answer question?',
      choices: [
        { choice_text: 'Old', is_correct: true },
        { choice_text: 'Wrong', is_correct: false },
      ],
    });
  createdQuestionIds.push(created.body.id);

  const res = await request(app)
    .patch(`/api/v1/question-sets/1/questions/${created.body.id}`)
    .set('Authorization', hostHeader)
    .send({
      choices: [
        { choice_text: 'New correct', is_correct: true },
        { choice_text: 'New wrong', is_correct: false },
      ],
    });

  expect(res.status).toBe(200);
  expect(res.body.answer).toBe('New correct');
  expect(res.body.id).toEqual(expect.any(Number));
  expect(res.body.choices.map((choice) => choice.choice_text)).toEqual(['New correct', 'New wrong']);
});

test('cover upload accepts PNG and stores a server-generated name', async () => {
  const res = await request(app)
    .post('/api/v1/question-sets/1/cover')
    .set('Authorization', hostHeader)
    .attach('cover', path.join(__dirname, '../../postman/fixtures/cover.png'));

  expect(res.status).toBe(200);
  expect(res.body.cover_url).toMatch(/^\/uploads\/covers\/set-1-.+\.png$/);
  uploadedCoverPaths.push(path.resolve(__dirname, '../../uploads/covers', path.basename(res.body.cover_url)));
});

test('cover upload rejects a text file', async () => {
  const res = await request(app)
    .post('/api/v1/question-sets/1/cover')
    .set('Authorization', hostHeader)
    .attach('cover', path.join(__dirname, '../../postman/fixtures/not-a-picture.txt'));

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
});
