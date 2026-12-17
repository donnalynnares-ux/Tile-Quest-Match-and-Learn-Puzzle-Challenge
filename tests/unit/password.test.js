process.env.DB_HOST ||= 'localhost';
process.env.DB_PORT ||= '5432';
process.env.DB_NAME ||= 'tile_quest_test';
process.env.DB_USER ||= 'postgres';
process.env.DB_PASSWORD ||= 'postgres';
process.env.HUB_API_KEY ||= 'test-hub-key';
process.env.JWT_SECRET ||= 'test-secret-that-is-only-used-for-automated-tests-12345678901234567890';
process.env.JWT_EXPIRES_IN ||= '1h';
process.env.CORS_ORIGINS ||= 'http://localhost:5173';

const password = require('../../src/security/password');

test('passwords are stored as bcrypt cost-10 hashes and verify successfully', async () => {
  const hash = await password.hash('Libro-2026');

  expect(hash).toMatch(/^\$2[aby]\$10\$.{53}$/);
  await expect(password.matches('Libro-2026', hash)).resolves.toBe(true);
  await expect(password.matches('wrong', hash)).resolves.toBe(false);
});

test('accounts without a stored hash always fail after the dummy comparison', async () => {
  await expect(password.matches('Libro-2026', null)).resolves.toBe(false);
});
