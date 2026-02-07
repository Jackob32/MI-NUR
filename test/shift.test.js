import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  doubleBooked,
  isoWeekRange,
  fillState,
  isFull,
  overlaps,
  scheduledHours,
  workload,
  moveShift,
  nextShiftId,
  nextUserId,
  parseCapacity,
  shiftByWeeks,
  staffOf,
  validateShift,
  interestsOf,
} from '../src/domain/shift.js';

const shiftOn = (id, day) => ({
  id,
  title: `Shift ${id}`,
  start: new Date(2026, 10, day, 6),
  end: new Date(2026, 10, day, 14),
  staffIds: [],
});

test('moveShift moves the shift that has the id, even when given a copy', () => {
  const shifts = [
    shiftOn(0, 24),
    shiftOn(1, 25),
    shiftOn(2, 26),
    shiftOn(3, 28),
  ];
  // react-big-calendar hands back a display copy, never the stored object
  const displayCopy = { ...shifts[2], _showCapacity: true };
  const start = new Date(2026, 10, 27, 6);
  const end = new Date(2026, 10, 27, 14);

  const next = moveShift(shifts, displayCopy.id, { start, end });

  assert.equal(next.length, 4);
  assert.deepEqual(
    next.map((shift) => shift.id),
    [0, 1, 2, 3],
  );
  assert.equal(next[2].start, start);
  assert.equal(next[2].end, end);
  assert.equal(next[3], shifts[3], 'the last shift must stay untouched');
  assert.equal(
    '_showCapacity' in next[2],
    false,
    'display-only fields must not be stored',
  );
});

test('moveShift leaves the list unchanged for an unknown id', () => {
  const shifts = [shiftOn(0, 24), shiftOn(1, 25)];
  const next = moveShift(shifts, 99, { start: new Date(), end: new Date() });
  assert.deepEqual(next, shifts);
});

test('nextShiftId continues after the highest stored id, not the seed length', () => {
  assert.equal(
    nextShiftId([shiftOn(0, 1), shiftOn(16, 2), shiftOn(17, 3)]),
    18,
  );
  assert.equal(nextShiftId([shiftOn(5, 1), shiftOn(2, 2)]), 6);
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

const edited = (changes) => ({ ...shiftOn(0, 24), capacity: 3, ...changes });

test('validateShift stores the capacity typed into the form as a number', () => {
  assert.deepEqual(validateShift(edited({ capacity: '4' })), {
    shift: edited({ capacity: 4 }),
  });
});

test('validateShift refuses a draft that must not be stored', () => {
  const cleared = new Date('');
  assert.ok('error' in validateShift(edited({ title: '' })));
  assert.ok('error' in validateShift(edited({ capacity: '0' })));
  assert.ok('error' in validateShift(edited({ start: cleared })));
  assert.ok('error' in validateShift(edited({ end: cleared })));
  assert.ok(
    'error' in validateShift(edited({ end: new Date(2026, 10, 24, 6) })),
    'a shift must end after it starts',
  );
});

test('validateShift refuses a blank title and trims the one it stores', () => {
  assert.ok('error' in validateShift(edited({ title: '   ' })));
  assert.equal(
    validateShift(edited({ title: '  Noční  ' })).shift.title,
    'Noční',
  );
});

const staff = Array.from({ length: 3 }, (_, id) => ({ id }));
const withCapacity = (capacity, n) => ({
  capacity,
  staffIds: staff.slice(0, n).map((u) => u.id),
});

test('fillState covers every capacity relation', () => {
  assert.equal(fillState(withCapacity(3, 0), staff), 'empty');
  assert.equal(fillState(withCapacity(3, 2), staff), 'partial');
  assert.equal(fillState(withCapacity(3, 3), staff), 'full');
  assert.equal(fillState(withCapacity(2, 3), staff), 'over');
});

test('fillState counts only ids that still name a user', () => {
  assert.equal(fillState({ capacity: 2, staffIds: [0, 9] }, staff), 'partial');
  assert.equal(fillState({ capacity: 2, staffIds: [9] }, staff), 'empty');
});

test('isFull once the capacity is reached or exceeded', () => {
  assert.equal(isFull(withCapacity(3, 2), staff), false);
  assert.equal(isFull(withCapacity(3, 3), staff), true);
  assert.equal(isFull(withCapacity(2, 3), staff), true);
  assert.equal(isFull({ capacity: 2, staffIds: [0, 9] }, staff), false);
});

test('overlaps is exclusive at the edges', () => {
  const at = (h) => new Date(2026, 10, 30, h);
  assert.equal(
    overlaps({ start: at(6), end: at(14) }, { start: at(14), end: at(22) }),
    false,
  );
  assert.equal(
    overlaps({ start: at(6), end: at(14) }, { start: at(13), end: at(15) }),
    true,
  );
});

const worked = (month, day, hour, length, ...staffIds) => ({
  start: new Date(2026, month, day, hour),
  end: new Date(2026, month, day, hour + length),
  staffIds,
});

test('scheduledHours sums per user id inside the range only', () => {
  const range = {
    from: new Date(2026, 10, 30),
    to: new Date(2026, 11, 6, 23, 59),
  };
  const shifts = [
    worked(10, 30, 6, 8, 1),
    worked(11, 2, 6, 8, 1, 2),
    worked(11, 7, 6, 8, 1, 2),
  ];
  assert.deepEqual(scheduledHours(shifts, range), { 1: 16, 2: 8 });
  assert.deepEqual(scheduledHours(shifts), { 1: 24, 2: 16 });
});

test('workload counts the ISO week and month of `now`', () => {
  const now = new Date(2026, 11, 2);
  const shifts = [
    worked(10, 30, 6, 8, 1),
    worked(11, 7, 6, 8, 1),
    worked(11, 7, 6, 8, 2),
  ];
  assert.deepEqual(workload(1, shifts, now), {
    totalShifts: 2,
    weekHours: 8,
    monthHours: 8,
  });
});

test('doubleBooked returns the employees already on an overlapping other shift', () => {
  const ana = { id: 1 };
  const bob = { id: 2 };
  const at = (h) => new Date(2026, 10, 30, h);
  const morning = { id: 10, start: at(6), end: at(14), staffIds: [1] };
  const evening = { id: 11, start: at(14), end: at(22), staffIds: [2] };
  const clash = { id: 12, start: at(13), end: at(15), staffIds: [] };
  const all = [morning, evening, clash];
  assert.deepEqual(doubleBooked(clash, [ana, bob], all), [ana, bob]);
  assert.deepEqual(doubleBooked(morning, [ana, bob], all), []);
});

test('fillState with capacity 0 is empty until someone is assigned, then over', () => {
  assert.equal(fillState(withCapacity(0, 0), staff), 'empty');
  assert.equal(fillState(withCapacity(0, 1), staff), 'over');
});

test('isoWeekRange spans Monday 00:00 to Sunday 23:59:59.999', () => {
  const { from, to } = isoWeekRange(new Date(2026, 11, 2, 15));
  assert.equal(from.getTime(), new Date(2026, 10, 30, 0, 0, 0, 0).getTime());
  assert.equal(to.getTime(), new Date(2026, 11, 6, 23, 59, 59, 999).getTime());
});

test('scheduledHours includes shifts starting exactly at the range bounds', () => {
  const from = new Date(2026, 10, 30, 6);
  const to = new Date(2026, 11, 6, 6);
  const shifts = [
    {
      start: from,
      end: new Date(2026, 10, 30, 14),
      staffIds: [1],
    },
    { start: to, end: new Date(2026, 11, 6, 14), staffIds: [1] },
    {
      start: new Date(to.getTime() + 1),
      end: new Date(2026, 11, 6, 14),
      staffIds: [1],
    },
  ];
  assert.deepEqual(scheduledHours(shifts, { from, to }), { 1: 16 });
});

// the zone is pinned because CI runs in UTC, where no DST change exists
test('shiftByWeeks keeps wall-clock time across the October DST change', () => {
  process.env.TZ = 'Europe/Prague';
  const shift = {
    id: 7,
    start: new Date(2026, 9, 19, 6),
    end: new Date(2026, 9, 19, 14),
  };
  const next = shiftByWeeks(shift, 1);
  assert.equal(next.start.getDate(), 26);
  assert.equal(next.start.getHours(), 6);
  assert.equal(next.end.getDate(), 26);
  assert.equal(next.end.getHours(), 14);
  assert.equal(next.id, 7);
  assert.equal(shift.start.getDate(), 19, 'the input must not be mutated');
});

test('shiftByWeeks keeps wall-clock time across the March DST change', () => {
  process.env.TZ = 'Europe/Prague';
  const shift = {
    start: new Date(2027, 2, 22, 6),
    end: new Date(2027, 2, 22, 14),
  };
  const next = shiftByWeeks(shift, 1);
  assert.equal(next.start.getDate(), 29);
  assert.equal(next.start.getHours(), 6);
  assert.equal(next.end.getHours(), 14);
});

test('shiftByWeeks with several weeks keeps the hour across both changes', () => {
  process.env.TZ = 'Europe/Prague';
  const shift = {
    start: new Date(2026, 9, 19, 6),
    end: new Date(2026, 9, 19, 14),
  };
  const next = shiftByWeeks(shift, 3);
  assert.equal(next.start.getMonth(), 10);
  assert.equal(next.start.getDate(), 9);
  assert.equal(next.start.getHours(), 6);
  const spring = shiftByWeeks(
    { start: new Date(2027, 2, 15, 6), end: new Date(2027, 2, 15, 14) },
    3,
  );
  assert.equal(spring.start.getDate(), 5);
  assert.equal(spring.start.getMonth(), 3);
  assert.equal(spring.start.getHours(), 6);
  assert.equal(spring.end.getHours(), 14);
});

test('staffOf joins ids to the current users, so a rename shows everywhere', () => {
  const users = [
    { id: 1, firstname: 'Jan' },
    { id: 2, firstname: 'Eva' },
  ];
  const shift = { staffIds: [2, 7, 1] };
  const names = (list) => staffOf(shift, list).map((u) => u.firstname);
  assert.deepEqual(names(users), ['Eva', 'Jan']);
  const renamed = users.map((u) =>
    u.id === 1 ? { ...u, firstname: 'Honza' } : u,
  );
  assert.deepEqual(names(renamed), ['Eva', 'Honza']);
});

test('interestsOf pairs each interest with its user and skips unknown ids', () => {
  const eva = { id: 2, firstname: 'Eva' };
  const shift = {
    interests: [
      { userId: 7, level: 'want' },
      { userId: 2, level: 'can' },
    ],
  };
  assert.deepEqual(interestsOf(shift, [eva]), [{ user: eva, level: 'can' }]);
});

test('nextUserId never reuses an id a shift still references', () => {
  const users = [{ id: 0 }, { id: 3 }];
  const referencing = (staffIds, interestIds = []) => ({
    staffIds,
    interests: interestIds.map((userId) => ({ userId, level: 'want' })),
  });
  assert.equal(nextUserId(users, []), 4);
  assert.equal(nextUserId(users, [referencing([7])]), 8);
  assert.equal(nextUserId(users, [referencing([], [9])]), 10);
  assert.equal(nextUserId([], []), 0);
});
