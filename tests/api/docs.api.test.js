const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

describe('API documentation', () => {
  afterAll(async () => {
    await sequelize.close();
  });

  test('serves an OpenAPI 3 document with at least 15 complete operations', async () => {
    const response = await request(app).get('/api/v1/openapi.json').expect(200);

    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.info.title).toBeTruthy();

    const operations = Object.entries(response.body.paths).flatMap(([path, pathItem]) =>
      ['get', 'post', 'patch', 'delete'].flatMap((verb) =>
        pathItem[verb] ? [{ path, verb, operation: pathItem[verb] }] : []
      )
    );

    expect(operations.length).toBeGreaterThanOrEqual(15);
    for (const { operation } of operations) {
      expect(operation.summary).toBeTruthy();
      expect(operation.responses).toBeTruthy();
      expect(Object.keys(operation.responses).length).toBeGreaterThan(0);
    }

    expect(JSON.stringify(response.body)).not.toMatch(/CHANGE_ME|AklatArena/);
  });

  test('serves Swagger UI', async () => {
    const response = await request(app).get('/api/v1/docs/').expect(200);

    expect(response.headers['content-type']).toMatch(/text\/html/);
    expect(response.text).toMatch(/swagger/i);
  });
});
