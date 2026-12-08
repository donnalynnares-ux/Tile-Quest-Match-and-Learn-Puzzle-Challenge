const express = require('express');
const request = require('supertest');
const { UniqueConstraintError } = require('sequelize');
const errorHandler = require('../../src/middlewares/error-handler');

function makeApp(error) {
  const app = express();
  app.get('/', (req, res, next) => next(error));
  app.use(errorHandler);
  return app;
}

test('database uniqueness errors use the mapped conflict response', async () => {
  const error = new UniqueConstraintError({
    message: 'private database detail',
    parent: { constraint: 'uq_one_seat', detail: 'private SQL detail' },
  });

  const response = await request(makeApp(error)).get('/');

  expect(response.status).toBe(409);
  expect(response.body).toEqual({
    error: {
      code: 'ALREADY_JOINED',
      message: 'This player already has a seat in that game.',
    },
  });
  expect(JSON.stringify(response.body)).not.toContain('private');
});

test('unexpected errors do not expose stack or database information', async () => {
  const response = await request(makeApp(new Error('private database detail'))).get('/');

  expect(response.status).toBe(500);
  expect(response.body.error.code).toBe('INTERNAL_ERROR');
  expect(response.body.error.message).not.toContain('private');
});

