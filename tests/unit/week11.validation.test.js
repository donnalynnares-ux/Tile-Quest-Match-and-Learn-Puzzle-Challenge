const express = require('express');
const request = require('supertest');
const { matchedData } = require('express-validator');
const sessionRules = require('../../src/validators/session.validator');
const questionSetRules = require('../../src/validators/question-set.validator');
const validate = require('../../src/middlewares/validate');
const errorHandler = require('../../src/middlewares/error-handler');

function makeApp(path, rules) {
  const app = express();
  app.use(express.json());
  app.post(path, rules, validate, (req, res) => {
    res.status(200).json(matchedData(req, { locations: ['body', 'params'] }));
  });
  app.use(errorHandler);
  return app;
}

test('invalid joining code and nickname return field-specific 400 errors', async () => {
  const app = makeApp('/sessions/:code/players', sessionRules.joinRules);
  const response = await request(app)
    .post('/sessions/12345/players')
    .send({ nickname: '' });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
  expect(response.body.error.details.map((item) => item.field)).toEqual(['code', 'nickname']);
});

test('matched data excludes client-supplied ownership and account fields', async () => {
  const app = makeApp('/question-sets', questionSetRules.createRules);
  const response = await request(app)
    .post('/question-sets')
    .send({ title: 'Valid title', host_id: 999, is_public: false });

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ title: 'Valid title', is_public: false });
});

test('nickname length is capped at the existing database column limit', async () => {
  const app = makeApp('/sessions/:code/players', sessionRules.joinRules);
  const response = await request(app)
    .post('/sessions/123456/players')
    .send({ nickname: 'x'.repeat(25) });

  expect(response.status).toBe(400);
  expect(response.body.error.details[0]).toMatchObject({ field: 'nickname' });
});

