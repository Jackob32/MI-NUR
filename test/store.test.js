import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store/createStore.js';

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
