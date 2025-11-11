import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plural } from '../src/domain/czech.js';

const forms = { one: 'směna', few: 'směny', other: 'směn' };

test('1 takes the one form', () => {
  assert.equal(plural(1, forms), 'směna');
});

test('2 to 4 take the few form', () => {
  for (const n of [2, 3, 4]) assert.equal(plural(n, forms), 'směny');
});

test('0 and 5+ take the other form', () => {
  for (const n of [0, 5, 11, 21, 22, 100])
    assert.equal(plural(n, forms), 'směn');
});

test('decimals (cs "many") fall back to the other form', () => {
  assert.equal(plural(1.5, forms), 'směn');
});
