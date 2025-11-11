import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  INTEREST_LEVELS,
  levelById,
  isEligible,
  byPreference,
} from '../src/domain/interest.js';

test('levels are ordered from most to least willing', () => {
  assert.deepEqual(
    INTEREST_LEVELS.map((l) => l.id),
    ['want', 'can', 'available', 'prefer_not', 'cannot'],
  );
});

test('only the first three levels are eligible', () => {
  assert.deepEqual(
    INTEREST_LEVELS.filter((l) => isEligible(l.id)).map((l) => l.id),
    ['want', 'can', 'available'],
  );
  assert.equal(isEligible('unknown'), false);
});

test('byPreference sorts want < can < available < ineligible', () => {
  const sorted = ['cannot', 'available', 'want', 'prefer_not', 'can']
    .map((level) => ({ level }))
    .sort(byPreference)
    .map((i) => i.level);
  assert.deepEqual(sorted.slice(0, 3), ['want', 'can', 'available']);
});

test('byPreference puts ineligible and unknown levels after all eligible ones', () => {
  const sorted = ['unknown', 'cannot', 'available', 'prefer_not', 'want', 'can']
    .map((level) => ({ level }))
    .sort(byPreference)
    .map((i) => i.level);
  assert.deepEqual(sorted.slice(0, 3), ['want', 'can', 'available']);
  assert.deepEqual(
    new Set(sorted.slice(3)),
    new Set(['unknown', 'cannot', 'prefer_not']),
  );
});

test('byPreference is exactly 0 for equal levels so a tie-breaker can follow', () => {
  assert.equal(byPreference({ level: 'can' }, { level: 'can' }), 0);
  assert.equal(byPreference({ level: 'cannot' }, { level: 'unknown' }), 0);
});

test('levelById finds a level or returns undefined', () => {
  assert.equal(levelById('want').label, 'Chci tuto směnu');
  assert.equal(levelById('nope'), undefined);
});
