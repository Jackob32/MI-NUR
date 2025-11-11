import moment from 'moment';

export const fillState = ({ capacity, employees }) => {
  if (employees.length === 0) return 'empty';
  if (employees.length < capacity) return 'partial';
  return employees.length === capacity ? 'full' : 'over';
};

// touching ends (one shift ends as the next starts) are not a clash
export const overlaps = (a, b) =>
  new Date(a.start) < new Date(b.end) && new Date(a.end) > new Date(b.start);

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

export const durationHours = ({ start, end }) =>
  (new Date(end) - new Date(start)) / 3600000;

export const isoWeekRange = (now = new Date()) => ({
  from: moment(now).startOf('isoWeek').toDate(),
  to: moment(now).endOf('isoWeek').toDate(),
});

export const scheduledHours = (shifts, range) => {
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

const roundToTenth = (n) => Math.round(n * 10) / 10;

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

/*
 * Matches by id: the calendar passes back display copies, so object identity
 * (indexOf) finds nothing and splice(-1) would overwrite the last shift.
 */
export function moveShift(events, id, changes) {
  return events.map((ev) => (ev.id === id ? { ...ev, ...changes } : ev));
}

export function nextShiftId(events) {
  return events.reduce((max, ev) => Math.max(max, ev.id), -1) + 1;
}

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

// Calendar weeks, not n * 7 * 24 h: that drifts an hour across a DST change.
export const shiftByWeeks = (shift, weeks) => ({
  ...shift,
  start: moment(shift.start).add(weeks, 'week').toDate(),
  end: moment(shift.end).add(weeks, 'week').toDate(),
});
