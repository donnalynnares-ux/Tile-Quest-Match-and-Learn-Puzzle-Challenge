const request = require('supertest');
jest.mock('../../src/services/results.service', () => ({
  getResults: jest.fn().mockResolvedValue({
    results: [{ session_code: '123456', podium: [] }],
  }),
}));

const app = require('../../src/app');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('host-only CRUD route is mounted and rejects missing identity', async () => {
  const response = await request(app).get('/api/v1/question-sets');

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('AUTH_REQUIRED');
});

test('session creation route is mounted and rejects missing identity', async () => {
  const response = await request(app).post('/api/v1/sessions').send({});

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('AUTH_REQUIRED');
});

test('session codes are validated before database lookup', async () => {
  const response = await request(app).get('/api/v1/sessions/not-a-code');

  expect(response.status).toBe(400);
  expect(response.body.error.details[0].field).toBe('code');
});

test('Hub results route remains mounted and requires its key', async () => {
  const response = await request(app).get('/api/v1/results');

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('HUB_KEY_REQUIRED');
});

test('Hub results route returns the service result with the configured key', async () => {
  const response = await request(app)
    .get('/api/v1/results')
    .set('X-Hub-Key', process.env.HUB_API_KEY);

  expect(response.status).toBe(200);
  expect(response.body.results[0].session_code).toBe('123456');
});

