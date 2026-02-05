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
  const known = new Set(users.map((u) => u.id));

  // every shift gets an entry here, so a lookup by shift id never misses
  const staff = /** @type {{ get(id: number): number[] }} */ (
    new Map(shifts.map((s) => [s.id, [...s.staffIds]]))
  );
  // greedy ranks by preference alone, so it keeps no hour tally
  const hours = strategy === 'greedy' ? null : scheduledHours(shifts);

  /**
   * @param {Shift} shift
   * @param {number} userId
   */
  const isOn = (shift, userId) => staff.get(shift.id).includes(userId);

  // MRV re-checks every pending shift after each fill, so the clash check
  // scans only that person's shifts instead of the whole schedule
  /** @type {Map<number, Shift[]>} */
  const shiftsOf = new Map();
  /**
   * @param {number} userId
   * @param {Shift} shift
   */
  const book = (userId, shift) => {
    const list = shiftsOf.get(userId);
    if (list) list.push(shift);
    else shiftsOf.set(userId, [shift]);
  };
  shifts.forEach((s) => s.staffIds.forEach((id) => book(id, s)));

  /**
   * @param {Shift} shift
   * @param {number} userId
   */
  const busyElsewhere = (shift, userId) =>
    (shiftsOf.get(userId) || []).some(
      (other) => other.id !== shift.id && overlaps(other, shift),
    );

  /** @param {Shift} shift */
  const freePlaces = (shift) => {
    const filled = staff.get(shift.id).filter((id) => known.has(id)).length;
    return Math.max(0, shift.capacity - filled);
  };

  /** @param {Shift} shift */
  const eligibleFor = (shift) =>
    shift.interests.filter(
      (i) =>
        isEligible(i.level) &&
        known.has(i.userId) &&
        !isOn(shift, i.userId) &&
        !busyElsewhere(shift, i.userId),
    );

  const rank = hours
    ? /** @type {(a: Interest, b: Interest) => number} */ (
        (a, b) =>
          byPreference(a, b) || (hours[a.userId] || 0) - (hours[b.userId] || 0)
      )
    : byPreference;

  let assigned = 0;
  /** @param {Shift} shift */
  const fill = (shift) => {
    const picks = eligibleFor(shift).sort(rank).slice(0, freePlaces(shift));
    picks.forEach(({ userId }) => {
      staff.get(shift.id).push(userId);
      book(userId, shift);
      if (hours) hours[userId] = (hours[userId] || 0) + durationHours(shift);
      assigned++;
    });
  };

  const candidates = shifts.filter(
    (s) =>
      !s.locked &&
      (!only || only.has(s.id)) &&
      s.interests.some((i) => isEligible(i.level)),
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
      staff.get(s.id).length === s.staffIds.length
        ? s
        : { ...s, staffIds: staff.get(s.id) },
    ),
    assigned,
    considered: candidates.length,
  };
}
