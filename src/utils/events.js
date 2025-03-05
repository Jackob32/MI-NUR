/* ── Pure shift-list operations (unit-tested in test/events.test.js) ─────── */

/**
 * Returns a new list with the shift `id` moved to `changes` (start/end/allDay).
 * Matches by id: the calendar passes back display copies, so object identity
 * (indexOf) finds nothing and splice(-1) would overwrite the last shift.
 */
export function moveShift(events, id, changes) {
  return events.map((ev) => (ev.id === id ? { ...ev, ...changes } : ev));
}

/** Next free shift id: one past the highest stored id. */
export function nextShiftId(events) {
  return events.reduce((max, ev) => Math.max(max, ev.id), -1) + 1;
}

/**
 * Capacity from a form field: a whole number >= 1, otherwise null.
 * Inputs deliver strings; storing "5" made `filled === capacity` false and
 * turned the slot totals into string concatenation.
 */
export function parseCapacity(value) {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n >= 1 ? n : null;
}
