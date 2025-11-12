import { isEligible, byPreference } from './interest.js';
import { overlaps, durationHours, scheduledHours } from './shift.js';

/** @import { Interest, Shift, User } from './types.js' */

/**
 * @param {Shift} a
 * @param {Shift} b
 */
const byStart = (a, b) =>
  new Date(a.start).getTime() - new Date(b.start).getTime();

/**
 * @param {Shift[]} shifts
 * @param {User[]} users
 * @param {{ strategy: 'mrv' | 'greedy' | 'balanced', only?: Set<number> }} options
 */
export function autoAssign(shifts, users, { strategy, only }) {
  /** @type {Map<string, User>} */
  const people = new Map();
  users.forEach((u) => {
    if (!people.has(u.email)) people.set(u.email, u);
  });

  // every shift gets an entry here, so a lookup by shift id never misses
  const staff = /** @type {{ get(id: number): User[] }} */ (
    new Map(shifts.map((s) => [s.id, [...s.employees]]))
  );
  // greedy ranks by preference alone, so it keeps no hour tally
  const hours = strategy === 'greedy' ? null : scheduledHours(shifts);

  /**
   * @param {Shift} shift
   * @param {string} email
   */
  const isOn = (shift, email) =>
    staff.get(shift.id).some((e) => e.email === email);

  /**
   * @param {Shift} shift
   * @param {string} email
   */
  // by email, not id, because interests only carry the email
  const busyElsewhere = (shift, email) =>
    shifts.some(
      (other) =>
        other.id !== shift.id && overlaps(other, shift) && isOn(other, email),
    );

  /** @param {Shift} shift */
  const freePlaces = (shift) =>
    Math.max(0, shift.capacity - staff.get(shift.id).length);

  /** @param {Shift} shift */
  const eligibleFor = (shift) =>
    (shift.interests || []).filter(
      (i) =>
        isEligible(i.level) &&
        people.has(i.email) &&
        !isOn(shift, i.email) &&
        !busyElsewhere(shift, i.email),
    );

  const rank = hours
    ? /** @type {(a: Interest, b: Interest) => number} */ (
        (a, b) =>
          byPreference(a, b) || (hours[a.email] || 0) - (hours[b.email] || 0)
      )
    : byPreference;

  let assigned = 0;
  /** @param {Shift} shift */
  const fill = (shift) => {
    const picks = eligibleFor(shift).sort(rank).slice(0, freePlaces(shift));
    picks.forEach(({ email }) => {
      // eligibleFor only offers emails present in people
      staff.get(shift.id).push(/** @type {User} */ (people.get(email)));
      if (hours) hours[email] = (hours[email] || 0) + durationHours(shift);
      assigned++;
    });
  };

  const candidates = shifts.filter(
    (s) =>
      !s.locked &&
      (!only || only.has(s.id)) &&
      (s.interests || []).some((i) => isEligible(i.level)),
  );

  if (strategy === 'mrv') {
    // most constrained first, so easy shifts cannot use up the only people a hard one has
    const pending = [...candidates];
    while (pending.length > 0) {
      let pick = /** @type {Shift | null} */ (null);
      let pickSlack = Infinity;
      pending.forEach((s) => {
        const slack = eligibleFor(s).length - freePlaces(s);
        if (
          pick === null ||
          slack < pickSlack ||
          (slack === pickSlack && byStart(s, pick) < 0)
        ) {
          pick = s;
          pickSlack = slack;
        }
      });
      // pending is non-empty, so forEach has set pick
      pending.splice(pending.indexOf(/** @type {Shift} */ (pick)), 1);
      fill(/** @type {Shift} */ (pick));
    }
  } else {
    [...candidates].sort(byStart).forEach(fill);
  }

  return {
    shifts: shifts.map((s) =>
      staff.get(s.id).length === s.employees.length
        ? s
        : { ...s, employees: staff.get(s.id) },
    ),
    assigned,
    considered: candidates.length,
  };
}
