import { createStore } from './createStore.js';
import { hasNumericId, removeWithRestore, reviveList } from './list.js';

/** @import { User } from '../domain/types.js' */

export const USERS_KEY = 'shifts_users_v2';

/** @param {User[]} users */
export const employeeOptions = (users) =>
  users.map((u) => ({ value: u, label: `${u.firstname} ${u.lastname}` }));

/** @param {{ storage?: Storage, seed: User[] }} options */
export function createUsersStore({ storage, seed }) {
  const store = createStore({
    key: USERS_KEY,
    initial: seed,
    storage,
    // createStore's default revive trusts array payloads, so "null" or "5" must be rejected here
    load: (stored) =>
      reviveList(
        stored,
        (e) => (hasNumericId(e) ? /** @type {User} */ (e) : null),
        seed,
      ),
  });

  return {
    ...store,
    /** @param {User} user */
    upsert(user) {
      store.set((list) =>
        list.some((u) => u.id === user.id)
          ? list.map((u) => (u.id === user.id ? user : u))
          : [...list, user],
      );
    },
    remove: (/** @type {number} */ id) => removeWithRestore(store, id),
    // Shifts and interests can still name seed people deleted from the store;
    // stored rows come first so an edited person wins over the seed row.
    known: () => [...store.get(), ...seed],
  };
}
