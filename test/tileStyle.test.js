import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftTileStyle } from '../src/components/shifts/tileStyle.js';
import { COLORS, STATUS } from '../src/constants/colors.js';
import { levelById } from '../src/domain/interest.js';

const shift = (overrides) => ({ capacity: 2, staffIds: [], ...overrides });
const users = [{ id: 1 }, { id: 2 }, { id: 3 }];

test('manager tiles follow fill state unless the shift has its own colour', () => {
  assert.equal(
    shiftTileStyle(shift(), 'manager', users).style.backgroundColor,
    STATUS.empty,
  );
  assert.equal(
    shiftTileStyle(shift({ staffIds: [1, 2, 3] }), 'manager', users).style
      .backgroundColor,
    STATUS.over,
  );
  assert.equal(
    shiftTileStyle(shift({ color: '#123456' }), 'manager', users).style
      .backgroundColor,
    '#123456',
  );
});

test('employee tiles: mine beats interest beats open/booked, manager colours ignored', () => {
  const style = (s) =>
    shiftTileStyle(shift({ color: '#123456', ...s }), 'employee', users);
  assert.equal(
    style({ _mine: true, _myLevel: 'want' }).style.backgroundColor,
    STATUS.mine,
  );
  assert.equal(style({}).style.backgroundColor, STATUS.open);
  assert.equal(
    style({ staffIds: [1, 2] }).style.backgroundColor,
    STATUS.booked,
  );
  assert.equal(style({ capacity: 0 }).style.backgroundColor, STATUS.booked);
});

test('an expressed interest renders as a light tile edged in the level colour', () => {
  const tile = shiftTileStyle(shift({ _myLevel: 'want' }), 'employee', users);
  assert.equal(tile.className, 'shift-tentative');
  assert.equal(tile.style.borderLeft, `4px solid ${levelById('want').color}`);
  assert.notEqual(tile.style.backgroundColor, levelById('want').color);
  assert.equal(
    shiftTileStyle(shift({ _myLevel: 'unknown' }), 'employee', users).style
      .borderLeft,
    `4px solid ${COLORS.slate}`,
  );
});
