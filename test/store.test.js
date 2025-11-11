import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store/createStore.js';
import { createShiftsStore } from '../src/store/shifts.js';
import { createUsersStore, employeeOptions } from '../src/store/users.js';

const memoryStorage = (seed = {}) => {
  const data = { ...seed };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
  };
};

test('set notifies subscribers until they unsubscribe', () => {
  const store = createStore({
    key: 'k',
    initial: { a: 1 },
    storage: memoryStorage(),
  });
  const seen = [];
  const unsubscribe = store.subscribe((v) => seen.push(v));
  store.set({ a: 2 });
  unsubscribe();
  store.set({ a: 3 });
  assert.deepEqual(seen, [{ a: 2 }]);
  assert.deepEqual(store.get(), { a: 3 });
});

test('set accepts an updater that receives the current value', () => {
  const store = createStore({
    key: 'k',
    initial: { n: 1 },
    storage: memoryStorage(),
  });
  store.set((cur) => ({ ...cur, n: cur.n + 1 }));
  assert.equal(store.get().n, 2);
});

test('set persists through the storage double', () => {
  const storage = memoryStorage();
  const store = createStore({ key: 'k', initial: { a: 1 }, storage });
  store.set({ a: 5 });
  assert.deepEqual(JSON.parse(storage.data.k), { a: 5 });
});

test('stored values are merged over the defaults', () => {
  const storage = memoryStorage({ k: JSON.stringify({ b: 9 }) });
  const store = createStore({ key: 'k', initial: { a: 1, b: 2 }, storage });
  assert.deepEqual(store.get(), { a: 1, b: 9 });
});

test('unparsable JSON falls back to the defaults', () => {
  const storage = memoryStorage({ k: '{nope' });
  const store = createStore({ key: 'k', initial: { a: 1 }, storage });
  assert.deepEqual(store.get(), { a: 1 });
});

test('custom load and save map between stored and in-memory shapes', () => {
  const storage = memoryStorage({ k: JSON.stringify([1, 2]) });
  const store = createStore({
    key: 'k',
    initial: [],
    load: (raw) => raw.map((n) => n * 10),
    save: (v) => v.map((n) => n / 10),
    storage,
  });
  assert.deepEqual(store.get(), [10, 20]);
  store.set([30]);
  assert.deepEqual(JSON.parse(storage.data.k), [3]);
});

test('stored null or non-object JSON keeps the object defaults', () => {
  for (const raw of ['null', '5', '"x"', '[1]']) {
    const storage = memoryStorage({ k: raw });
    const store = createStore({ key: 'k', initial: { a: 1 }, storage });
    assert.deepEqual(store.get(), { a: 1 }, raw);
  }
});

test('set still updates and notifies when storage.setItem throws', () => {
  const storage = memoryStorage();
  storage.setItem = () => {
    throw new Error('quota');
  };
  const store = createStore({ key: 'k', initial: { a: 1 }, storage });
  const seen = [];
  store.subscribe((v) => seen.push(v));
  store.set({ a: 2 });
  assert.deepEqual(store.get(), { a: 2 });
  assert.deepEqual(seen, [{ a: 2 }]);
});

const mk = (id, extra = {}) => ({
  id,
  title: `Shift ${id}`,
  start: new Date(2026, 0, 5 + id, 8),
  end: new Date(2026, 0, 5 + id, 16),
  capacity: 2,
  note: '',
  locked: false,
  employees: [],
  interests: [],
  ...extra,
});

const draft = (title) => ({
  title,
  start: new Date(2026, 1, 1),
  end: new Date(2026, 1, 2),
});

const savedPayload = JSON.stringify([
  {
    id: 3,
    title: 'Morning',
    start: '2026-01-05T07:00:00.000Z',
    end: '2026-01-05T15:00:00.000Z',
    capacity: 2,
    note: 'bring keys',
    locked: true,
    color: '#ff0000',
    employees: [
      {
        id: 1,
        firstname: 'Jan',
        lastname: 'Novák',
        email: 'jan@x.cz',
        worktime: 40,
        type: 'employee',
        phone: '123',
      },
    ],
    interests: [
      { email: 'eva@x.cz', firstname: 'Eva', lastname: 'K', level: 'want' },
    ],
  },
]);

test('shifts: a v2 payload from the current build loads with Date instances', () => {
  const storage = memoryStorage({ shifts_events_v2: savedPayload });
  const [shift] = createShiftsStore({ storage, seed: [] }).get();
  assert.ok(shift.start instanceof Date && shift.end instanceof Date);
  assert.equal(shift.start.toISOString(), '2026-01-05T07:00:00.000Z');
  assert.equal(shift.end.toISOString(), '2026-01-05T15:00:00.000Z');
  assert.deepEqual(
    { ...shift, start: undefined, end: undefined },
    { ...JSON.parse(savedPayload)[0], start: undefined, end: undefined },
  );
});

test('shifts: saves start/end as ISO strings under the v2 key', () => {
  const storage = memoryStorage();
  const store = createShiftsStore({ storage, seed: [] });
  store.add([draft('a')]);
  const stored = JSON.parse(storage.data.shifts_events_v2);
  assert.equal(stored[0].start, new Date(2026, 1, 1).toISOString());
});

test('shifts: empty storage seeds, and non-array stored values fall back to the seed', () => {
  const seed = [mk(0)];
  assert.deepEqual(
    createShiftsStore({ storage: memoryStorage(), seed }).get(),
    seed,
  );
  for (const bad of ['null', '5', '{"a":1}']) {
    const storage = memoryStorage({ shifts_events_v2: bad });
    assert.deepEqual(createShiftsStore({ storage, seed }).get(), seed, bad);
  }
});

test('shifts: a storage that throws on read falls back to the seed', () => {
  const storage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {},
  };
  const seed = [mk(0)];
  assert.deepEqual(createShiftsStore({ storage, seed }).get(), seed);
});

test('shifts: add assigns fresh ids, never reusing one after a reload', () => {
  const storage = memoryStorage();
  const first = createShiftsStore({ storage, seed: [mk(0), mk(1)] });
  first.add([draft('a'), draft('b')]);
  assert.deepEqual(
    first.get().map((s) => s.id),
    [0, 1, 2, 3],
  );
  const reloaded = createShiftsStore({ storage, seed: [] });
  reloaded.add([draft('c')]);
  assert.deepEqual(
    reloaded.get().map((s) => s.id),
    [0, 1, 2, 3, 4],
  );
});

test('shifts: update replaces by id', () => {
  const store = createShiftsStore({
    storage: memoryStorage(),
    seed: [mk(0), mk(1)],
  });
  store.update({ ...mk(1), title: 'Changed' });
  assert.deepEqual(
    store.get().map((s) => s.title),
    ['Shift 0', 'Changed'],
  );
});

test('shifts: move matches by id even when given a display copy', () => {
  const store = createShiftsStore({
    storage: memoryStorage(),
    seed: [mk(0), mk(1)],
  });
  const displayCopy = { ...store.get()[0] };
  const start = new Date(2026, 2, 1);
  store.move(displayCopy.id, { start });
  assert.equal(store.get()[0].start, start);
  assert.equal(store.get()[1].start.getTime(), mk(1).start.getTime());
});

test('shifts: replace sets the whole list', () => {
  const store = createShiftsStore({ storage: memoryStorage(), seed: [mk(0)] });
  store.replace([mk(5), mk(6)]);
  assert.deepEqual(
    store.get().map((s) => s.id),
    [5, 6],
  );
});

test('shifts: restore after remove keeps the original index and later edits', () => {
  const store = createShiftsStore({
    storage: memoryStorage(),
    seed: [mk(0), mk(1), mk(2)],
  });
  const a = store.get()[1];
  const { restore } = store.remove(a.id);
  assert.deepEqual(
    store.get().map((s) => s.id),
    [0, 2],
  );
  store.update({ ...mk(2), title: 'Edited B' });
  restore();
  assert.deepEqual(
    store.get().map((s) => s.id),
    [0, 1, 2],
  );
  assert.equal(store.get()[1], a);
  assert.equal(store.get()[2].title, 'Edited B');
});

test('shifts: invalid entries are dropped, all-invalid payloads fall back to the seed', () => {
  const valid = JSON.parse(savedPayload)[0];
  const seed = [mk(0)];
  const load = (entries) =>
    createShiftsStore({
      storage: memoryStorage({ shifts_events_v2: JSON.stringify(entries) }),
      seed,
    }).get();
  const mixed = load([
    null,
    { id: 'x', start: valid.start, end: valid.end },
    { ...valid, end: 'nope' },
    valid,
  ]);
  assert.deepEqual(
    mixed.map((s) => s.id),
    [3],
  );
  assert.deepEqual(load([null, { id: 'x' }]), seed);
  assert.deepEqual(load([{ id: 1, start: null, end: null }]), seed);
  assert.deepEqual(load([]), []);
});

test('shifts: removing an unknown id is a no-op and its restore does nothing', () => {
  const store = createShiftsStore({ storage: memoryStorage(), seed: [mk(0)] });
  const before = store.get();
  const { restore } = store.remove(99);
  assert.equal(store.get(), before);
  restore();
  assert.equal(store.get(), before);
});

test('shifts: calling restore twice does not duplicate the shift', () => {
  const store = createShiftsStore({
    storage: memoryStorage(),
    seed: [mk(0), mk(1)],
  });
  const { restore } = store.remove(0);
  restore();
  restore();
  assert.deepEqual(
    store.get().map((s) => s.id),
    [0, 1],
  );
});

test('shifts: restore clamps the index when the list shrank meanwhile', () => {
  const store = createShiftsStore({
    storage: memoryStorage(),
    seed: [mk(0), mk(1), mk(2)],
  });
  const { restore } = store.remove(2);
  store.remove(1);
  restore();
  assert.deepEqual(
    store.get().map((s) => s.id),
    [0, 2],
  );
});

const user = (id, firstname) => ({
  id,
  firstname,
  lastname: 'X',
  email: `${id}@x.cz`,
  worktime: 40,
  type: 'employee',
  phone: '',
});

test('users: upsert inserts a new user and replaces an existing one by id', () => {
  const store = createUsersStore({
    storage: memoryStorage(),
    seed: [user(1, 'A'), user(2, 'B')],
  });
  store.upsert(user(3, 'C'));
  store.upsert(user(1, 'A2'));
  assert.deepEqual(
    store.get().map((x) => x.firstname),
    ['A2', 'B', 'C'],
  );
});

test('users: restore re-inserts at the original index and keeps later edits', () => {
  const store = createUsersStore({
    storage: memoryStorage(),
    seed: [user(1, 'A'), user(2, 'B'), user(3, 'C')],
  });
  const { restore } = store.remove(2);
  assert.deepEqual(
    store.get().map((x) => x.id),
    [1, 3],
  );
  store.upsert(user(3, 'C2'));
  restore();
  assert.deepEqual(
    store.get().map((x) => x.firstname),
    ['A', 'B', 'C2'],
  );
});

test('users: changes persist under the v2 key', () => {
  const storage = memoryStorage();
  const store = createUsersStore({ storage, seed: [user(1, 'A')] });
  store.upsert(user(2, 'B'));
  assert.deepEqual(
    JSON.parse(storage.data.shifts_users_v2).map((x) => x.id),
    [1, 2],
  );
});

test('users: invalid entries are dropped, all-invalid falls back, empty stays empty', () => {
  const seed = [user(1, 'A')];
  const load = (entries) =>
    createUsersStore({
      storage: memoryStorage({ shifts_users_v2: JSON.stringify(entries) }),
      seed,
    }).get();
  assert.deepEqual(load([null, { id: 'x' }, user(7, 'G')]), [user(7, 'G')]);
  assert.deepEqual(load([null]), seed);
  assert.deepEqual(load([]), []);
});

test('users: a storage that throws on read falls back to the seed', () => {
  const storage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {},
  };
  const seed = [user(1, 'A')];
  assert.deepEqual(createUsersStore({ storage, seed }).get(), seed);
});

test('users: non-array stored values fall back to the seed', () => {
  const seed = [{ id: 1 }];
  for (const bad of ['null', '5', '{"a":1}']) {
    const storage = memoryStorage({ shifts_users_v2: bad });
    assert.deepEqual(createUsersStore({ storage, seed }).get(), seed, bad);
  }
});

test('users: known lists stored users first, so edits win and deleted seed people still resolve', () => {
  const store = createUsersStore({
    storage: memoryStorage(),
    seed: [user(1, 'A'), user(2, 'B')],
  });
  store.upsert(user(1, 'A2'));
  store.remove(2);
  const find = (email) => store.known().find((u) => u.email === email);
  assert.equal(find('1@x.cz').firstname, 'A2');
  assert.equal(find('2@x.cz').firstname, 'B');
  assert.equal(find('9@x.cz'), undefined);
});

test('employeeOptions maps users to select options', () => {
  const user = { id: 1, firstname: 'Jan', lastname: 'Novák' };
  assert.deepEqual(employeeOptions([user]), [
    { value: user, label: 'Jan Novák' },
  ]);
});
