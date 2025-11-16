import { defaultStorage } from './createStore.js';
import { hasNumericId, reviveList } from './list.js';
import { SHIFTS_KEY } from './shifts.js';
import { USERS_KEY } from './users.js';

/** @import { Level, User } from '../domain/types.js' */

/**
 * @typedef {object} V2User
 * @property {number} id
 * @property {string} firstname
 * @property {string} lastname
 * @property {string} email
 * @property {string} [phone]
 * @property {'manager' | 'employee'} type
 * @property {number} worktime
 */

/** @typedef {Pick<V2User, 'id' | 'email' | 'firstname' | 'lastname'>} Person */

/**
 * The fields the migration rewrites; every other field passes through.
 * @typedef {object} V2Shift
 * @property {Person[]} [employees]
 * @property {{ email: string, level: Level }[]} [interests]
 */

const V2_SHIFTS_KEY = 'shifts_events_v2';
const V2_USERS_KEY = 'shifts_users_v2';

/**
 * @template {V2Shift} S
 * @param {S[]} v2Shifts
 * @param {Person[]} people
 */
// Email first, as v2 itself matched people by email. The id finds a copy made
// before the person's email changed, but only with the same name: v2 gave a
// new user the id of a deleted one.
function linkPeople(v2Shifts, people) {
  /** @param {string} email */
  const byEmail = (email) => people.find((p) => p.email === email);
  /** @param {Person} copy */
  const byIdAndName = (copy) =>
    people.find(
      (p) =>
        p.id === copy.id &&
        p.firstname === copy.firstname &&
        p.lastname === copy.lastname,
    );
  /** @param {Person} copy */
  const idOf = (copy) => (byEmail(copy.email) ?? byIdAndName(copy))?.id;

  return v2Shifts.map(({ employees = [], interests = [], ...shift }) => ({
    ...shift,
    // a person re-added after an email change has two copies on the shift
    staffIds: [
      ...new Set(employees.map(idOf).filter((id) => id !== undefined)),
    ],
    interests: interests.flatMap(({ email, level }) => {
      const person = byEmail(email);
      return person ? [{ userId: person.id, level }] : [];
    }),
  }));
}

/**
 * @template {V2Shift} S
 * @param {S[]} v2Shifts
 * @param {V2User[]} v2Users
 */
export function migrateV2toV3(v2Shifts, v2Users) {
  return {
    shifts: linkPeople(v2Shifts, v2Users),
    users: v2Users.map(({ type, worktime, ...user }) => ({
      ...user,
      role: type,
      weeklyHours: worktime,
    })),
  };
}

/** @param {any} item untrusted parsed storage, so any shape */
const reviveItem = (item) => (hasNumericId(item) ? item : null);

/**
 * @param {Storage} storage
 * @param {string} key
 */
// A corrupt payload, or a non-empty one with nothing usable, counts as absent;
// each key on its own, so one bad key cannot lose the other.
const readList = (storage, key) => {
  let stored;
  try {
    stored = JSON.parse(storage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
  return reviveList(stored, reviveItem, null);
};

/**
 * @param {Storage} storage
 * @param {[string, unknown][]} entries
 */
// All or nothing: a half-written v3 would block the retry on the next load.
function writeAll(storage, entries) {
  try {
    entries.forEach(([key, value]) =>
      storage.setItem(key, JSON.stringify(value)),
    );
  } catch {
    entries.forEach(([key]) => storage.removeItem(key));
  }
}

/** @param {{ storage?: Storage, seedUsers: User[] }} options */
// Runs before the stores load. Writing v3 makes it run once; the v2 keys are
// left as they were.
export function migrateV2Storage({ storage = defaultStorage(), seedUsers }) {
  try {
    if (
      !storage ||
      storage.getItem(SHIFTS_KEY) !== null ||
      storage.getItem(USERS_KEY) !== null
    ) {
      return;
    }
    const v2Shifts = readList(storage, V2_SHIFTS_KEY);
    const v2Users = readList(storage, V2_USERS_KEY);
    if (v2Users) {
      const { shifts, users } = migrateV2toV3(v2Shifts ?? [], v2Users);
      writeAll(
        storage,
        v2Shifts
          ? [
              [SHIFTS_KEY, shifts],
              [USERS_KEY, users],
            ]
          : [[USERS_KEY, users]],
      );
    } else if (v2Shifts) {
      // users never saved in v2 are the seed's, whose ids, emails and names
      // the shifts copied
      writeAll(storage, [[SHIFTS_KEY, linkPeople(v2Shifts, seedUsers)]]);
    }
  } catch {
    /* unusable storage: the stores fall back to their seeds */
  }
}
