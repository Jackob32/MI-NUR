/**
 * @template T
 * @typedef {object} Store
 * @property {() => T} get
 * @property {(next: T | ((value: T) => T)) => void} set
 * @property {(listener: (value: T) => void) => () => void} subscribe
 */

/** @returns {Storage | undefined} */
export const defaultStorage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * @param {unknown} v
 * @returns {v is Record<string, unknown>}
 */
const isPlainObject = (v) =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * @template T
 * @param {object} options
 * @param {string} options.key
 * @param {T} options.initial
 * @param {(stored: unknown) => T} [options.load]
 * @param {(value: T) => unknown} [options.save]
 * @param {Storage} [options.storage]
 * @returns {Store<T>}
 */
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
    /** @type {(stored: unknown) => T} */ (
      (stored) => {
        if (!isPlainObject(initial)) return stored;
        return isPlainObject(stored) ? { ...initial, ...stored } : initial;
      }
    );

  const read = () => {
    try {
      const raw = storage && storage.getItem(key);
      return raw ? revive(JSON.parse(raw)) : initial;
    } catch {
      return initial;
    }
  };

  const listeners = new Set();
  let value = read();

  // Another tab wrote the same key: adopt its value, or this tab's next write
  // would overwrite that change with a stale list.
  globalThis.addEventListener?.('storage', (event) => {
    if (event.storageArea !== storage || event.key !== key) return;
    value = read();
    listeners.forEach((listener) => listener(value));
  });

  return {
    get: () => value,
    set(next) {
      value =
        typeof next === 'function'
          ? /** @type {(value: T) => T} */ (next)(value)
          : next;
      try {
        if (storage) storage.setItem(key, JSON.stringify(save(value)));
      } catch {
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
