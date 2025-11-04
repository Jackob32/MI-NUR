import { createStore } from './createStore.js';
import { hasNumericId, removeWithRestore, reviveList } from './list.js';

export const USERS_KEY = 'shifts_users_v2';

export const employeeOptions = (users) =>
  users.map((u) => ({ value: u, label: `${u.firstname} ${u.lastname}` }));

export function createUsersStore({ storage, seed }) {
  const store = createStore({
    key: USERS_KEY,
    initial: seed,
    storage,
    // createStore's default revive trusts array payloads, so "null" or "5" must be rejected here
    load: (stored) =>
      reviveList(stored, (e) => (hasNumericId(e) ? e : null), seed),
  });

  return {
    ...store,
    upsert(user) {
      store.set((list) =>
        list.some((u) => u.id === user.id)
          ? list.map((u) => (u.id === user.id ? user : u))
          : [...list, user],
      );
    },
    remove: (id) => removeWithRestore(store, id),
    // Shifts and interests can still name seed people deleted from the store;
    // stored rows come first so an edited person wins over the seed row.
    known: () => [...store.get(), ...seed],
  };
}
