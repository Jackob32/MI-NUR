import moment from 'moment';

/** @import { Level, Shift, User } from './types.js' */

/**
 * @param {Pick<Shift, 'staffIds'>} shift
 * @param {User[]} users
 */
// Deleting a user leaves their id on shifts so undo can bring them back;
// until then the id is skipped.
export const staffOf = ({ staffIds }, users) =>
  staffIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u) => u !== undefined);

/**
 * @param {Pick<Shift, 'interests'>} shift
 * @param {User[]} users
 * @returns {{ user: User, level: Level }[]}
 */
export const interestsOf = ({ interests }, users) =>
  interests.flatMap(({ userId, level }) => {
    const user = users.find((u) => u.id === userId);
    return user ? [{ user, level }] : [];
  });

/**
 * @param {Pick<Shift, 'capacity' | 'staffIds'>} shift
 * @param {User[]} users
 */
export const fillState = (shift, users) => {
  const filled = staffOf(shift, users).length;
  if (filled === 0) return 'empty';
  if (filled < shift.capacity) return 'partial';
  return filled === shift.capacity ? 'full' : 'over';
};

/**
 * @param {Pick<Shift, 'capacity' | 'staffIds'>} shift
 * @param {User[]} users
 */
// over capacity counts too: there is no free place either way
export const isFull = (shift, users) =>
  staffOf(shift, users).length >= shift.capacity;

/**
 * @param {Pick<Shift, 'start' | 'end'>} a
 * @param {Pick<Shift, 'start' | 'end'>} b
 */
// touching ends (one shift ends as the next starts) are not a clash
export const overlaps = (a, b) =>
  new Date(a.start) < new Date(b.end) && new Date(a.end) > new Date(b.start);

/**
 * @param {Shift} shift
 * @param {User[]} people
 * @param {Shift[]} shifts
 */
export const doubleBooked = (shift, people, shifts) =>
  people.filter((person) =>
    shifts.some(
      (other) =>
        other.id !== shift.id &&
        overlaps(other, shift) &&
        other.staffIds.includes(person.id),
    ),
  );

/** @param {Pick<Shift, 'start' | 'end'>} shift */
export const durationHours = ({ start, end }) =>
  (new Date(end).getTime() - new Date(start).getTime()) / 3600000;

export const isoWeekRange = (now = new Date()) => ({
  from: moment(now).startOf('isoWeek').toDate(),
  to: moment(now).endOf('isoWeek').toDate(),
});

export const monthRange = (now = new Date()) => ({
  from: moment(now).startOf('month').toDate(),
  to: moment(now).endOf('month').toDate(),
});

/**
 * @param {Pick<Shift, 'start'>} shift
 * @param {{ from: Date, to: Date }} range
 */
export const startsIn = (shift, range) => {
  const start = new Date(shift.start);
  return start >= range.from && start <= range.to;
};

/**
 * @param {Shift[]} shifts
 * @param {{ from: Date, to: Date }} [range]
 */
export const scheduledHours = (shifts, range) => {
  /** @type {Record<number, number>} */
  const hours = {};
  shifts.forEach((shift) => {
    if (range && !startsIn(shift, range)) return;
    const length = durationHours(shift);
    shift.staffIds.forEach((id) => {
      hours[id] = (hours[id] || 0) + length;
    });
  });
  return hours;
};

/** @param {number} n */
const roundToTenth = (n) => Math.round(n * 10) / 10;

/**
 * @param {number} userId
 * @param {Shift[]} shifts
 */
export const workload = (userId, shifts, now = new Date()) => {
  const mine = shifts.filter((s) => s.staffIds.includes(userId));
  return {
    totalShifts: mine.length,
    weekHours: roundToTenth(
      scheduledHours(mine, isoWeekRange(now))[userId] ?? 0,
    ),
    monthHours: roundToTenth(
      scheduledHours(mine, monthRange(now))[userId] ?? 0,
    ),
  };
};

/**
 * @param {Shift[]} shifts
 * @param {number} id
 * @param {Partial<Shift>} changes
 */
/*
 * Matches by id: the calendar passes back display copies, so object identity
 * (indexOf) finds nothing and splice(-1) would overwrite the last shift.
 */
export function moveShift(shifts, id, changes) {
  return shifts.map((shift) =>
    shift.id === id ? { ...shift, ...changes } : shift,
  );
}

/** @param {Pick<Shift, 'id'>[]} shifts */
export function nextShiftId(shifts) {
  return shifts.reduce((max, shift) => Math.max(max, shift.id), -1) + 1;
}

/**
 * @param {Pick<User, 'id'>[]} users
 * @param {Pick<Shift, 'staffIds' | 'interests'>[]} shifts
 */
// Ids that shifts still reference stay taken, or a new hire would inherit a
// deleted person's shifts.
export function nextUserId(users, shifts) {
  const taken = [
    ...users.map((u) => u.id),
    ...shifts.flatMap((s) => [
      ...s.staffIds,
      ...s.interests.map((i) => i.userId),
    ]),
  ];
  return taken.reduce((max, id) => Math.max(max, id), -1) + 1;
}

/** @param {unknown} value */
/*
 * Inputs deliver strings; storing "5" made `filled === capacity` false and
 * turned the slot totals into string concatenation.
 */
export function parseCapacity(value) {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n >= 1 ? n : null;
}

/**
 * @param {Omit<Shift, 'capacity'> & { capacity: unknown }} draft
 * @returns {{ shift: Shift } | { error: string }}
 */
export function validateShift(draft) {
  const title = draft.title.trim();
  if (!title) return { error: 'Vyplňte název směny.' };
  const capacity = parseCapacity(draft.capacity);
  if (!capacity) return { error: 'Kapacita musí být celé číslo alespoň 1.' };
  const start = new Date(draft.start).getTime();
  const end = new Date(draft.end).getTime();
  // a cleared datetime field yields an Invalid Date, which compares as false
  if (isNaN(start) || isNaN(end) || start >= end) {
    return { error: 'Začátek směny musí být před koncem.' };
  }
  return { shift: { ...draft, title, capacity } };
}

/**
 * @template {Pick<Shift, 'start' | 'end'>} T
 * @param {T} shift
 * @param {number} weeks
 */
// Calendar weeks, not n * 7 * 24 h: that drifts an hour across a DST change.
export const shiftByWeeks = (shift, weeks) => ({
  ...shift,
  start: moment(shift.start).add(weeks, 'week').toDate(),
  end: moment(shift.end).add(weeks, 'week').toDate(),
});
