/** @import { Store } from './createStore.js' */

/**
 * @template {{ id: number }} T
 * @param {Store<T[]>} store
 * @param {number} id
 * @returns {{ restore(): void }}
 */
/*
 * Restoring against the current list (not a saved snapshot) keeps edits made
 * between remove and undo; the index is clamped as the list may have shrunk.
 */
export function removeWithRestore(store, id) {
  const list = store.get();
  const index = list.findIndex((item) => item.id === id);
  if (index === -1) return { restore() {} };
  const removed = list[index];
  store.set(list.filter((item) => item.id !== id));
  return {
    restore() {
      const current = store.get();
      if (current.some((item) => item.id === id)) return;
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, removed);
      store.set(next);
    },
  };
}

/**
 * @template T, F
 * @param {unknown} stored
 * @param {(item: unknown) => T | null} reviveItem
 * @param {F} fallback
 * @returns {T[] | F}
 */
// An emptied list is valid; only a payload with nothing usable falls back.
export function reviveList(stored, reviveItem, fallback) {
  if (!Array.isArray(stored)) return fallback;
  const kept = /** @type {T[]} */ (stored.map(reviveItem).filter(Boolean));
  return kept.length || !stored.length ? kept : fallback;
}

/** @param {any} e untrusted parsed storage, so any shape */
export const hasNumericId = (e) =>
  !!e && typeof e === 'object' && Number.isFinite(e.id);
