const { calculatePoints } = require('../../src/services/gameplay.service');

test('scores correct answers using the server-side time limit', () => {
  expect(calculatePoints(true, 0)).toBe(1000);
  expect(calculatePoints(true, 10_000)).toBe(750);
  expect(calculatePoints(true, 20_000)).toBe(500);
  expect(calculatePoints(true, 20_001)).toBe(0);
});

test('wrong answers always score zero', () => {
  expect(calculatePoints(false, 0)).toBe(0);
  expect(calculatePoints(false, 10_000)).toBe(0);
});
