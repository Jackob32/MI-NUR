import { createStore } from './createStore.js';
import { hasNumericId, removeWithRestore, reviveList } from './list.js';
import { moveShift, nextShiftId } from '../domain/shift.js';

/** @import { Shift } from '../domain/types.js' */

// v3: shifts reference users by id; v2 embedded copies of them (see migrate.js)
export const SHIFTS_KEY = 'shifts_events_v3';

/**
 * @param {any} e untrusted parsed storage, so any shape
 * @returns {Shift | null}
 */
// Hand-edited or corrupt entries are dropped instead of crashing the calendar.
function revive(e) {
  /** @param {unknown} v */
  const dated = (v) => typeof v === 'string' || typeof v === 'number';
  if (!hasNumericId(e) || !dated(e.start) || !dated(e.end)) return null;
  const start = new Date(e.start);
  const end = new Date(e.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return {
    ...e,
    start,
    end,
    staffIds: Array.isArray(e.staffIds) ? e.staffIds : [],
    interests: Array.isArray(e.interests) ? e.interests : [],
  };
}

/** @param {{ storage?: Storage, seed: Shift[] }} options */
export function createShiftsStore({ storage, seed }) {
  const store = createStore({
    key: SHIFTS_KEY,
    initial: seed,
    storage,
    // stored "null" or "5" would get past createStore's default revive
    load: (stored) => reviveList(stored, revive, seed),
  });

  return {
    ...store,
    /** @param {Omit<Shift, 'id'>[]} drafts */
    add(drafts) {
      store.set((list) => {
        const next = [...list];
        drafts.forEach((draft) =>
          next.push({ ...draft, id: nextShiftId(next) }),
        );
        return next;
      });
    },
    /** @param {Shift} shift */
    update(shift) {
      store.set((list) => list.map((s) => (s.id === shift.id ? shift : s)));
    },
    /**
     * @param {number} id
     * @param {Partial<Shift>} changes
     */
    move(id, changes) {
      store.set((list) => moveShift(list, id, changes));
    },
    remove: (/** @type {number} */ id) => removeWithRestore(store, id),
    /** @param {Shift[]} nextShifts */
    replace(nextShifts) {
      store.set(nextShifts);
    },
  };
}
