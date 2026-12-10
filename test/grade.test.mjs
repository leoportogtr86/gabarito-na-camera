import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpret, grade, csv } from '../src/grade.mjs';
import { EXAMPLE_KEY, SHEET } from '../src/layout.mjs';

test('localiza uma alternativa preenchida', () => assert.equal(interpret([.01, .72, 0, 0, .05]).answer, 'B'));
test('distingue cartão em branco, duas marcas e marca fraca', () => {
  assert.equal(interpret([0, 0, 0, 0, 0]).state, 'blank');
  assert.equal(interpret([.82, .75, 0, 0, 0]).state, 'multiple');
  assert.equal(interpret([.82, .3, 0, 0, 0]).state, 'uncertain');
});
test('nota bloqueada se houver gabarito incompleto ou ambiguidade', () => {
  const missing = [...EXAMPLE_KEY]; missing[0] = '';
  const uncertain = [...EXAMPLE_KEY]; uncertain[0] = '';
  assert.equal(grade(missing, EXAMPLE_KEY).grade, null);
  assert.equal(grade(EXAMPLE_KEY, uncertain).grade, null);
  assert.throws(() => csv(EXAMPLE_KEY, uncertain));
});
test('acerto, branco e anulação rendem nota de 0 a 10', () => {
  const key = [...EXAMPLE_KEY]; key[1] = '*';
  const answers = [...EXAMPLE_KEY]; answers[0] = '-'; answers[1] = '';
  assert.deepEqual(grade(key, answers), { hits: 18, pending: 0, missing: 0, annulled: 1, grade: 9.5 });
  assert.match(csv(key, answers), /1;A;Em branco;0\r\n2;Anulada;;0,5/);
});
test('cada questão tem cinco centros distintos dentro do A4', () => {
  assert.equal(SHEET.bubbles.length, 20);
  assert.equal(new Set(SHEET.bubbles.flat().map(p => p.join(':'))).size, 100);
  assert.ok(SHEET.bubbles.flat().every(([x,y]) => x > 47 && x < 793 && y > 47 && y < 1141));
});

test('a nota e a exportação usam a quantidade selecionada', () => {
  for (const count of [10, 37, 50, 51, 100]) {
    const key = Array(count).fill('A');
    assert.equal(grade(key, key).grade, 10);
    assert.equal(grade(key, Array(count).fill('B')).grade, 0);
    const answers = key.map((_, i) => i === 0 ? 'A' : 'B');
    assert.equal(grade(key, answers).grade, 10 / count);
    assert.equal(csv(key, answers).trim().split('\r\n').length, count + 1);
  }
  assert.throws(() => grade(Array(9).fill('A'), Array(9).fill('A')));
  assert.throws(() => grade(Array(10).fill('A'), Array(11).fill('A')));
});
