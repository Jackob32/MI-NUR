import moment from 'moment';

/** @import { Shift, User } from './types.js' */

/** @param {Pick<Shift, 'capacity' | 'employees'>} shift */
export const fillState = ({ capacity, employees }) => {
  if (employees.length === 0) return 'empty';
  if (employees.length < capacity) return 'partial';
  return employees.length === capacity ? 'full' : 'over';
};

/**
 * @param {Pick<Shift, 'start' | 'end'>} a
 * @param {Pick<Shift, 'start' | 'end'>} b
 */
// touching ends (one shift ends as the next starts) are not a clash
export const overlaps = (a, b) =>
  new Date(a.start) < new Date(b.end) && new Date(a.end) > new Date(b.start);

/**
 * @param {Shift} shift
 * @param {User[]} employees
 * @param {Shift[]} shifts
 */
// compares user ids, unlike the email-keyed assignment guards
export const doubleBooked = (shift, employees, shifts) =>
  employees.filter((emp) =>
    shifts.some(
      (other) =>
        other.id !== shift.id &&
        overlaps(other, shift) &&
        other.employees.some((e) => e.id === emp.id),
    ),
  );

/** @param {Pick<Shift, 'start' | 'end'>} shift */
export const durationHours = ({ start, end }) =>
  (new Date(end).getTime() - new Date(start).getTime()) / 3600000;

export const isoWeekRange = (now = new Date()) => ({
  from: moment(now).startOf('isoWeek').toDate(),
  to: moment(now).endOf('isoWeek').toDate(),
});

/**
 * @param {Shift[]} shifts
 * @param {{ from: Date, to: Date }} [range]
 */
export const scheduledHours = (shifts, range) => {
  /** @type {Record<string, number>} */
  const hours = {};
  shifts.forEach((shift) => {
    const start = new Date(shift.start);
    if (range && (start < range.from || start > range.to)) return;
    const length = durationHours(shift);
    (shift.employees || []).forEach(({ email }) => {
      hours[email] = (hours[email] || 0) + length;
    });
  });
  return hours;
};

/** @param {number} n */
const roundToTenth = (n) => Math.round(n * 10) / 10;

/**
 * @param {string} email
 * @param {Shift[]} shifts
 */
export const workload = (email, shifts, now = new Date()) => {
  const mine = shifts.filter((s) =>
    (s.employees || []).some((e) => e.email === email),
  );
  const month = {
    from: moment(now).startOf('month').toDate(),
    to: moment(now).endOf('month').toDate(),
  };
  return {
    totalShifts: mine.length,
    weekHours: roundToTenth(
      scheduledHours(mine, isoWeekRange(now))[email] ?? 0,
    ),
    monthHours: roundToTenth(scheduledHours(mine, month)[email] ?? 0),
  };
};

/**
 * @param {Shift[]} events
 * @param {number} id
 * @param {Partial<Shift>} changes
 */
/*
 * Matches by id: the calendar passes back display copies, so object identity
 * (indexOf) finds nothing and splice(-1) would overwrite the last shift.
 */
export function moveShift(events, id, changes) {
  return events.map((ev) => (ev.id === id ? { ...ev, ...changes } : ev));
}

/** @param {Pick<Shift, 'id'>[]} events */
export function nextShiftId(events) {
  return events.reduce((max, ev) => Math.max(max, ev.id), -1) + 1;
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
