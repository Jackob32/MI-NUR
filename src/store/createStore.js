const defaultStorage = () => {
  try {
    return globalThis.localStorage;
  } catch (e) {
    return undefined;
  }
};

const isPlainObject = (v) =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

// Storage failures (quota, private mode, bad JSON) must never break the UI,
// so every access degrades to the in-memory value.
export function createStore({
  key,
  initial,
  load,
  save = (value) => value,
  storage = defaultStorage(),
}) {
  const revive =
    load ||
    ((stored) => {
      if (!isPlainObject(initial)) return stored;
      return isPlainObject(stored) ? { ...initial, ...stored } : initial;
    });

  const read = () => {
    try {
      const raw = storage && storage.getItem(key);
      return raw ? revive(JSON.parse(raw)) : initial;
    } catch (e) {
      return initial;
    }
  };

  const listeners = new Set();
  let value = read();

  return {
    get: () => value,
    set(next) {
      value = typeof next === 'function' ? next(value) : next;
      try {
        if (storage) storage.setItem(key, JSON.stringify(save(value)));
      } catch (e) {
        /* ignore */
      }
      listeners.forEach((listener) => listener(value));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
