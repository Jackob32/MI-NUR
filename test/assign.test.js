import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoAssign } from '../src/domain/assign.js';

const STRATEGIES = ['greedy', 'balanced', 'mrv'];

const user = (name) => ({
  id: name,
  email: `${name}@example.com`,
  firstname: name,
  lastname: name,
});

const interest = (level) => (person) => ({
  email: person.email,
  firstname: person.firstname,
  lastname: person.lastname,
  level,
});
const want = interest('want');
const can = interest('can');
const preferNot = interest('prefer_not');
const cannot = interest('cannot');

// '08-16' is 08:00–16:00 on 30 Nov 2026; '08-16+2' is the same two days later
const shift = (id, hours, interests, extra = {}) => {
  const [range, daysLater = '0'] = hours.split('+');
  const [from, to] = range.split('-').map(Number);
  const day = 30 + Number(daysLater);
  return {
    id,
    title: `Shift ${id}`,
    start: new Date(2026, 10, day, from),
    end: new Date(2026, 10, day, to),
    capacity: 1,
    locked: false,
    employees: [],
    interests,
    ...extra,
  };
};

const staff = (shifts, id) =>
  shifts.find((s) => s.id === id).employees.map((e) => e.id);

// A and B overlap in time; X wants both, Y can only do A.
const X = user('x');
const Y = user('y');
const A = shift(1, '08-16', [want(X), can(Y)]);
const B = shift(2, '10-18', [want(X)]);

test('mrv fills the constrained shift first', () => {
  const { shifts, assigned, considered } = autoAssign([A, B], [X, Y], {
    strategy: 'mrv',
  });
  assert.deepEqual(staff(shifts, 1), ['y']);
  assert.deepEqual(staff(shifts, 2), ['x']);
  assert.equal(assigned, 2);
  assert.equal(considered, 2);
});

test('mrv breaks a slack tie by the earlier start, not array order', () => {
  const later = shift(1, '10-18', [want(X)]);
  const earlier = shift(2, '08-16', [want(X)]);
  const { shifts } = autoAssign([later, earlier], [X], { strategy: 'mrv' });
  assert.deepEqual(staff(shifts, 2), ['x']);
  assert.deepEqual(staff(shifts, 1), []);
});

test('greedy takes shifts chronologically and leaves B empty', () => {
  const { shifts, assigned } = autoAssign([A, B], [X, Y], {
    strategy: 'greedy',
  });
  assert.deepEqual(staff(shifts, 1), ['x']);
  assert.deepEqual(staff(shifts, 2), []);
  assert.equal(assigned, 1);
});

test('never assigns prefer_not or cannot', () => {
  const only = shift(1, '08-16', [preferNot(X), cannot(Y)], { capacity: 2 });
  for (const strategy of STRATEGIES) {
    const { shifts, assigned, considered } = autoAssign([only], [X, Y], {
      strategy,
    });
    assert.deepEqual(staff(shifts, 1), [], strategy);
    assert.equal(assigned, 0, strategy);
    assert.equal(considered, 0, strategy);
  }
});

test('keeps existing staff and never exceeds capacity', () => {
  const Z = user('z');
  const W = user('w');
  const half = shift(1, '08-16', [want(Z), want(X), want(Y), can(W)], {
    capacity: 2,
    employees: [Z],
  });
  for (const strategy of STRATEGIES) {
    const { shifts, assigned } = autoAssign([half], [X, Y, Z, W], {
      strategy,
    });
    assert.deepEqual(staff(shifts, 1), ['z', 'x'], strategy);
    assert.equal(assigned, 1, strategy);
  }
});

test('skips a person manually assigned to an overlapping shift', () => {
  const manual = shift(1, '08-16', [], { employees: [X] });
  const open = shift(2, '10-18', [want(X), can(Y)]);
  for (const strategy of STRATEGIES) {
    const { shifts } = autoAssign([manual, open], [X, Y], { strategy });
    assert.deepEqual(staff(shifts, 1), ['x'], strategy);
    assert.deepEqual(staff(shifts, 2), ['y'], strategy);
  }
});

test('staff on a locked shift still block an overlapping shift', () => {
  const locked = shift(1, '08-16', [], { locked: true, employees: [X] });
  const open = shift(2, '10-18', [want(X), can(Y)]);
  for (const strategy of STRATEGIES) {
    const { shifts } = autoAssign([locked, open], [X, Y], { strategy });
    assert.deepEqual(staff(shifts, 2), ['y'], strategy);
  }
});

test('a shift that starts as another ends is not a clash', () => {
  const morning = shift(1, '06-14', [], { employees: [X] });
  const evening = shift(2, '14-22', [want(X)]);
  for (const strategy of STRATEGIES) {
    const { shifts } = autoAssign([morning, evening], [X], { strategy });
    assert.deepEqual(staff(shifts, 2), ['x'], strategy);
  }
});

test('leaves locked shifts untouched even when listed in only', () => {
  const locked = shift(1, '08-16', [want(X)], { locked: true });
  for (const strategy of STRATEGIES) {
    const { shifts, assigned, considered } = autoAssign([locked], [X], {
      strategy,
      only: new Set([1]),
    });
    assert.equal(shifts[0], locked, strategy);
    assert.equal(assigned, 0, strategy);
    assert.equal(considered, 0, strategy);
  }
});

test('only fills the listed shifts', () => {
  const first = shift(1, '08-16', [want(X)]);
  const second = shift(2, '08-16+2', [want(Y)]);
  const { shifts, assigned, considered } = autoAssign([first, second], [X, Y], {
    strategy: 'greedy',
    only: new Set([2]),
  });
  assert.deepEqual(staff(shifts, 1), []);
  assert.deepEqual(staff(shifts, 2), ['y']);
  assert.equal(assigned, 1);
  assert.equal(considered, 1);
});

test('skips interests whose email matches no user', () => {
  const ghost = user('ghost');
  const open = shift(1, '08-16', [want(ghost), can(Y)]);
  for (const strategy of STRATEGIES) {
    const { shifts, assigned } = autoAssign([open], [Y], { strategy });
    assert.deepEqual(staff(shifts, 1), ['y'], strategy);
    assert.equal(assigned, 1, strategy);
  }
});

test('assigns the user object, not the interest', () => {
  const { shifts } = autoAssign([shift(1, '08-16', [want(X)])], [X], {
    strategy: 'greedy',
  });
  assert.equal(shifts[0].employees[0], X);
});

test('the first user with an email wins', () => {
  const stale = { ...X, firstname: 'stale' };
  const { shifts } = autoAssign([shift(1, '08-16', [want(X)])], [X, stale], {
    strategy: 'greedy',
  });
  assert.equal(shifts[0].employees[0], X);
});

test('balanced prefers the person with fewer scheduled hours at equal preference', () => {
  const worked = shift(1, '08-16+2', [], { employees: [X] });
  const open = shift(2, '08-16', [want(X), want(Y)]);
  assert.deepEqual(
    staff(
      autoAssign([worked, open], [X, Y], { strategy: 'balanced' }).shifts,
      2,
    ),
    ['y'],
  );
  assert.deepEqual(
    staff(autoAssign([worked, open], [X, Y], { strategy: 'greedy' }).shifts, 2),
    ['x'],
  );
});

test('balanced counts hours assigned earlier in the same run', () => {
  const monday = shift(1, '08-16', [want(X), want(Y)]);
  const tuesday = shift(2, '08-16+1', [want(X), want(Y)]);
  const balanced = autoAssign([monday, tuesday], [X, Y], {
    strategy: 'balanced',
  }).shifts;
  assert.deepEqual(staff(balanced, 1), ['x']);
  assert.deepEqual(staff(balanced, 2), ['y']);
  const greedy = autoAssign([monday, tuesday], [X, Y], {
    strategy: 'greedy',
  }).shifts;
  assert.deepEqual(staff(greedy, 2), ['x']);
});

test('does not mutate its input', () => {
  const shifts = [
    A,
    B,
    shift(3, '08-16+2', [want(X), can(Y)], { capacity: 2 }),
    shift(4, '08-16+3', [want(Y)], { locked: true }),
  ];
  const users = [X, Y];
  const before = structuredClone({ shifts, users });
  for (const strategy of STRATEGIES) {
    autoAssign(shifts, users, { strategy });
    assert.deepEqual({ shifts, users }, before, strategy);
  }
});
