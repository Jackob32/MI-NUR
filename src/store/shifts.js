import { createStore } from './createStore.js';
import { hasNumericId, removeWithRestore, reviveList } from './list.js';
import { moveShift, nextShiftId } from '../domain/shift.js';

// v2: v1 data could hold duplicate shift ids (drag-and-drop bug) and old seed emails
export const SHIFTS_KEY = 'shifts_events_v2';

// Hand-edited or corrupt entries are dropped instead of crashing the calendar.
function revive(e) {
  const dated = (v) => typeof v === 'string' || typeof v === 'number';
  if (!hasNumericId(e) || !dated(e.start) || !dated(e.end)) return null;
  const start = new Date(e.start);
  const end = new Date(e.end);
  return Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())
    ? null
    : { ...e, start, end };
}

export function createShiftsStore({ storage, seed }) {
  const store = createStore({
    key: SHIFTS_KEY,
    initial: seed,
    storage,
    // createStore's default revive trusts array payloads, so "null" or "5" must be rejected here
    load: (stored) => reviveList(stored, revive, seed),
  });

  return {
    ...store,
    add(drafts) {
      store.set((list) => {
        const next = [...list];
        drafts.forEach((draft) =>
          next.push({ ...draft, id: nextShiftId(next) }),
        );
        return next;
      });
    },
    update(shift) {
      store.set((list) => list.map((s) => (s.id === shift.id ? shift : s)));
    },
    move(id, changes) {
      store.set((list) => moveShift(list, id, changes));
    },
    remove: (id) => removeWithRestore(store, id),
    replace(nextShifts) {
      store.set(nextShifts);
    },
  };
}
