import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSheet, exampleFor, isQuestionCount } from '../src/layout.mjs';

test('cada quantidade de 10 a 100 ocupa o A4 sem cruzar bolinhas', () => {
  const stamps = new Set();
  for (let count = 10; count <= 100; count++) {
    const sheet = makeSheet(count);
    stamps.add(sheet.flags.join());
    assert.equal(sheet.bubbles.length, count);
    assert.equal(exampleFor(count).answers.length, count);
    const marks = sheet.bubbles.flat();
    marks.forEach(([x, y], i) => {
      assert.ok(x > 47 + sheet.radius && x < 793 - sheet.radius && y >= 275 && y < 1060);
      for (const [u,v] of marks.slice(i + 1)) assert.ok(Math.hypot(x-u,y-v) > 2 * sheet.radius + 3);
    });
  }
  assert.equal(stamps.size, 91);
  for (const count of [9, 101, 20.5, '20', NaN]) assert.equal(isQuestionCount(count), false);
});

test('o cartão de 20 questões conserva posições e marcas do modelo original', () => {
  const sheet = makeSheet(20);
  assert.equal(sheet.version, 1);
  assert.equal(sheet.radius, 14);
  assert.deepEqual(sheet.orientation, [[88,47],[112,47]]);
  assert.ok(sheet.flags.every(flag => !flag));
  assert.deepEqual(sheet.bubbles[0][0], [143,299]);
  assert.deepEqual(sheet.bubbles[19][4], [719,911]);
});
