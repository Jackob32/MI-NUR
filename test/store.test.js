import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store/createStore.js';
import { createShiftsStore } from '../src/store/shifts.js';
import { createUsersStore, employeeOptions } from '../src/store/users.js';
import { migrateV2Storage, migrateV2toV3 } from '../src/store/migrate.js';

const memoryStorage = (seed = {}) => {
  const data = { ...seed };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => {
      delete data[k];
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

test('a write from another tab replaces the value and notifies', (t) => {
  // Node has no window events; stand in for the browser's addEventListener
  const handlers = [];
  globalThis.addEventListener = (type, handler) => {
    if (type === 'storage') handlers.push(handler);
  };
  t.after(() => delete globalThis.addEventListener);

  const storage = memoryStorage({ k: JSON.stringify({ a: 1 }) });
  const store = createStore({ key: 'k', initial: { a: 0 }, storage });
  const seen = [];
  store.subscribe((v) => seen.push(v));
  const fire = (event) => handlers.forEach((handler) => handler(event));

  storage.data.k = JSON.stringify({ a: 2 });
  fire({ storageArea: memoryStorage(), key: 'k' });
  fire({ storageArea: storage, key: 'other-key' });
  assert.deepEqual(store.get(), { a: 1 }, 'unrelated events are ignored');

  fire({ storageArea: storage, key: 'k' });
  assert.deepEqual(store.get(), { a: 2 });
  assert.deepEqual(seen, [{ a: 2 }]);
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
  staffIds: [],
  interests: [],
  ...extra,
});

const draft = (title) => ({
  title,
  start: new Date(2026, 1, 1),
  end: new Date(2026, 1, 2),
});

const v2Payload = JSON.stringify([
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
        id: 2,
        firstname: 'Eva',
        lastname: 'K',
        email: 'eva@x.cz',
        worktime: 20,
        type: 'manager',
        phone: '',
      },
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
      { email: 'jan@x.cz', firstname: 'Jan', lastname: 'Novák', level: 'can' },
    ],
  },
]);

const v3Payload = JSON.stringify([
  {
    id: 3,
    title: 'Morning',
    start: '2026-01-05T07:00:00.000Z',
    end: '2026-01-05T15:00:00.000Z',
    capacity: 2,
    note: 'bring keys',
    locked: true,
    color: '#ff0000',
    staffIds: [2, 1],
    interests: [
      { userId: 2, level: 'want' },
      { userId: 1, level: 'can' },
    ],
  },
]);

const v3Interests = JSON.parse(v3Payload)[0].interests;

const v2Users = [
  {
    id: 1,
    firstname: 'Jan',
    lastname: 'Novák',
    email: 'jan@x.cz',
    worktime: 40,
    type: 'employee',
    phone: '123',
  },
  {
    id: 2,
    firstname: 'Eva',
    lastname: 'K',
    email: 'eva@x.cz',
    worktime: 20,
    type: 'manager',
    phone: '',
  },
];

const v3Users = [
  {
    id: 1,
    firstname: 'Jan',
    lastname: 'Novák',
    email: 'jan@x.cz',
    phone: '123',
    role: 'employee',
    weeklyHours: 40,
  },
  {
    id: 2,
    firstname: 'Eva',
    lastname: 'K',
    email: 'eva@x.cz',
    phone: '',
    role: 'manager',
    weeklyHours: 20,
  },
];

test('migrateV2toV3: the v2 fixture keeps every assignment and interest, now by id', () => {
  const { shifts, users } = migrateV2toV3(JSON.parse(v2Payload), v2Users);
  assert.deepEqual(shifts, JSON.parse(v3Payload));
  assert.deepEqual(users, v3Users);
});

test('migrateV2toV3: people matching no user by email or id are dropped', () => {
  const [shift] = JSON.parse(v2Payload);
  const ghost = { id: 99, email: 'ghost@x.cz', firstname: 'G', lastname: 'H' };
  const { shifts } = migrateV2toV3(
    [
      {
        ...shift,
        employees: [...shift.employees, ghost],
        interests: [...shift.interests, { ...ghost, level: 'can' }],
      },
    ],
    v2Users,
  );
  assert.deepEqual(shifts[0].staffIds, [2, 1]);
  assert.deepEqual(shifts[0].interests, v3Interests);
});

test('migrateV2toV3: matches by email first, then by id and name for a changed email', () => {
  const [shift] = JSON.parse(v2Payload);
  const jan = shift.employees.find((e) => e.id === 1);
  const { shifts } = migrateV2toV3(
    [
      { ...shift, employees: [{ ...jan, email: 'old@x.cz' }] },
      { ...shift, id: 4, employees: [{ ...jan, id: 2 }] },
    ],
    v2Users,
  );
  assert.deepEqual(
    shifts.map((s) => s.staffIds),
    [[1], [1]],
  );
});

test('migrateV2toV3: an id reused by someone with another name is dropped', () => {
  const [shift] = JSON.parse(v2Payload);
  const leaver = {
    id: 1,
    firstname: 'Karel',
    lastname: 'Odešel',
    email: 'k@x.cz',
  };
  const { shifts } = migrateV2toV3(
    [{ ...shift, employees: [leaver] }],
    v2Users,
  );
  assert.deepEqual(shifts[0].staffIds, []);
});

test('migrateV2toV3: a v2 shift without employees migrates with no staff', () => {
  const [shift] = JSON.parse(v2Payload);
  delete shift.employees;
  const { shifts } = migrateV2toV3([shift], v2Users);
  assert.deepEqual(shifts[0].staffIds, []);
});

test('v2 storage is migrated once into the v3 keys, which win from then on', () => {
  const storage = memoryStorage({
    shifts_events_v2: v2Payload,
    shifts_users_v2: JSON.stringify(v2Users),
  });
  migrateV2Storage({ storage, seedUsers: [] });
  const [shift] = createShiftsStore({ storage, seed: [] }).get();
  assert.ok(shift.start instanceof Date);
  assert.deepEqual(shift.staffIds, [2, 1]);
  assert.deepEqual(createUsersStore({ storage, seed: [] }).get(), v3Users);

  storage.setItem('shifts_users_v2', '[]');
  migrateV2Storage({ storage, seedUsers: [] });
  assert.deepEqual(createUsersStore({ storage, seed: [] }).get(), v3Users);
});

test('without stored v2 users, v2 shifts are matched against the seed users', () => {
  const storage = memoryStorage({ shifts_events_v2: v2Payload });
  migrateV2Storage({ storage, seedUsers: v3Users });
  const [shift] = createShiftsStore({ storage, seed: [] }).get();
  assert.deepEqual(shift.staffIds, [2, 1]);
  assert.deepEqual(shift.interests, v3Interests);
  assert.equal(storage.data.shifts_users_v3, undefined);
});

test('a corrupt or all-invalid v2 users payload counts as absent, so the shifts still migrate', () => {
  for (const bad of ['{nope', '[null, {"id": "x"}]']) {
    const storage = memoryStorage({
      shifts_events_v2: v2Payload,
      shifts_users_v2: bad,
    });
    migrateV2Storage({ storage, seedUsers: v3Users });
    const [shift] = createShiftsStore({ storage, seed: [] }).get();
    assert.deepEqual(shift.staffIds, [2, 1], bad);
    assert.equal(storage.data.shifts_users_v3, undefined, bad);
  }
});

test('with only v2 users stored, only the users key is written', () => {
  const storage = memoryStorage({ shifts_users_v2: JSON.stringify(v2Users) });
  migrateV2Storage({ storage, seedUsers: [] });
  assert.deepEqual(JSON.parse(storage.data.shifts_users_v3), v3Users);
  assert.equal(storage.data.shifts_events_v3, undefined);
});

test('a single existing v3 key blocks the migration', () => {
  const storage = memoryStorage({
    shifts_users_v3: '[]',
    shifts_events_v2: v2Payload,
    shifts_users_v2: JSON.stringify(v2Users),
  });
  migrateV2Storage({ storage, seedUsers: [] });
  assert.equal(storage.data.shifts_events_v3, undefined);
  assert.equal(storage.data.shifts_users_v3, '[]');
});

test('a failed write removes the v3 keys it wrote, so the next load retries', () => {
  const storage = memoryStorage({
    shifts_events_v2: v2Payload,
    shifts_users_v2: JSON.stringify(v2Users),
  });
  const setItem = storage.setItem;
  storage.setItem = (k, v) => {
    if (k === 'shifts_users_v3') throw new Error('quota');
    setItem(k, v);
  };
  migrateV2Storage({ storage, seedUsers: [] });
  assert.equal(storage.data.shifts_events_v3, undefined);
  assert.equal(storage.data.shifts_users_v3, undefined);

  storage.setItem = setItem;
  migrateV2Storage({ storage, seedUsers: [] });
  assert.deepEqual(JSON.parse(storage.data.shifts_users_v3), v3Users);
  assert.equal(JSON.parse(storage.data.shifts_events_v3).length, 1);
});

test('shifts: a v3 payload loads with Date instances', () => {
  const storage = memoryStorage({ shifts_events_v3: v3Payload });
  const [shift] = createShiftsStore({ storage, seed: [] }).get();
  assert.ok(shift.start instanceof Date && shift.end instanceof Date);
  assert.equal(shift.start.toISOString(), '2026-01-05T07:00:00.000Z');
  assert.equal(shift.end.toISOString(), '2026-01-05T15:00:00.000Z');
  assert.deepEqual(
    { ...shift, start: undefined, end: undefined },
    { ...JSON.parse(v3Payload)[0], start: undefined, end: undefined },
  );
});

test('shifts: saves start/end as ISO strings under the v3 key', () => {
  const storage = memoryStorage();
  const store = createShiftsStore({ storage, seed: [] });
  store.add([draft('a')]);
  const stored = JSON.parse(storage.data.shifts_events_v3);
  assert.equal(stored[0].start, new Date(2026, 1, 1).toISOString());
});

test('shifts: empty storage seeds, and non-array stored values fall back to the seed', () => {
  const seed = [mk(0)];
  assert.deepEqual(
    createShiftsStore({ storage: memoryStorage(), seed }).get(),
    seed,
  );
  for (const bad of ['null', '5', '{"a":1}']) {
    const storage = memoryStorage({ shifts_events_v3: bad });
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
  const valid = JSON.parse(v3Payload)[0];
  const seed = [mk(0)];
  const load = (entries) =>
    createShiftsStore({
      storage: memoryStorage({ shifts_events_v3: JSON.stringify(entries) }),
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

test('shifts: an entry without staff or interest lists loads with empty ones', () => {
  const bare = JSON.parse(v3Payload)[0];
  delete bare.staffIds;
  delete bare.interests;
  const [loaded] = createShiftsStore({
    storage: memoryStorage({ shifts_events_v3: JSON.stringify([bare]) }),
    seed: [],
  }).get();
  assert.deepEqual(loaded.staffIds, []);
  assert.deepEqual(loaded.interests, []);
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
  phone: '',
  role: 'employee',
  weeklyHours: 40,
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

test('users: changes persist under the v3 key', () => {
  const storage = memoryStorage();
  const store = createUsersStore({ storage, seed: [user(1, 'A')] });
  store.upsert(user(2, 'B'));
  assert.deepEqual(
    JSON.parse(storage.data.shifts_users_v3).map((x) => x.id),
    [1, 2],
  );
});

test('users: invalid entries are dropped, all-invalid falls back, empty stays empty', () => {
  const seed = [user(1, 'A')];
  const load = (entries) =>
    createUsersStore({
      storage: memoryStorage({ shifts_users_v3: JSON.stringify(entries) }),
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
    const storage = memoryStorage({ shifts_users_v3: bad });
    assert.deepEqual(createUsersStore({ storage, seed }).get(), seed, bad);
  }
});

test('employeeOptions maps users to select options', () => {
  const user = { id: 1, firstname: 'Jan', lastname: 'Novák' };
  assert.deepEqual(employeeOptions([user]), [
    { value: user, label: 'Jan Novák' },
  ]);
});
