import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveShift, nextShiftId, parseCapacity } from '../src/utils/events.js';

const shift = (id, day) => ({
  id,
  title: `Shift ${id}`,
  start: new Date(2026, 10, day, 6),
  end: new Date(2026, 10, day, 14),
  employees: [],
});

test('moveShift moves the shift that has the id, even when given a copy', () => {
  const events = [shift(0, 24), shift(1, 25), shift(2, 26), shift(3, 28)];
  // react-big-calendar hands back a display copy, never the stored object
  const displayCopy = { ...events[2], _showCapacity: true };
  const start = new Date(2026, 10, 27, 6);
  const end = new Date(2026, 10, 27, 14);

  const next = moveShift(events, displayCopy.id, { start, end });

  assert.equal(next.length, 4);
  assert.deepEqual(next.map((e) => e.id), [0, 1, 2, 3]);
  assert.equal(next[2].start, start);
  assert.equal(next[2].end, end);
  assert.equal(next[3], events[3], 'the last shift must stay untouched');
  assert.equal('_showCapacity' in next[2], false, 'display-only fields must not be stored');
});

test('moveShift leaves the list unchanged for an unknown id', () => {
  const events = [shift(0, 24), shift(1, 25)];
  const next = moveShift(events, 99, { start: new Date(), end: new Date() });
  assert.deepEqual(next, events);
});

test('nextShiftId continues after the highest stored id, not the seed length', () => {
  assert.equal(nextShiftId([shift(0, 1), shift(16, 2), shift(17, 3)]), 18);
  assert.equal(nextShiftId([shift(5, 1), shift(2, 2)]), 6);
  assert.equal(nextShiftId([]), 0);
});

test('parseCapacity accepts whole numbers >= 1 from form input strings', () => {
  assert.equal(parseCapacity('5'), 5);
  assert.equal(parseCapacity(3), 3);
  assert.equal(parseCapacity(' 2 '), 2);
  assert.equal(parseCapacity('0'), null);
  assert.equal(parseCapacity('-1'), null);
  assert.equal(parseCapacity('2.5'), null);
  assert.equal(parseCapacity(''), null);
  assert.equal(parseCapacity('abc'), null);
});

test('mix blends #rrggbb colours', async () => {
  const { mix } = await import('../src/constants/colors.js');
  assert.equal(mix('#000000', '#ffffff', 0), '#000000');
  assert.equal(mix('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  // 5,150,105 -> 0.15*c + 0.85*255 = 217.5, 239.25, 232.5
  assert.equal(mix('#059669', '#FFFFFF', 0.85), '#daefe9');
});
