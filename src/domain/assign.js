import { isEligible, byPreference } from './interest.js';
import { overlaps, durationHours, scheduledHours } from './shift.js';

const byStart = (a, b) => new Date(a.start) - new Date(b.start);

export function autoAssign(shifts, users, { strategy, only }) {
  const people = new Map();
  users.forEach((u) => {
    if (!people.has(u.email)) people.set(u.email, u);
  });

  const staff = new Map(shifts.map((s) => [s.id, [...s.employees]]));
  // greedy ranks by preference alone, so it keeps no hour tally
  const hours = strategy === 'greedy' ? null : scheduledHours(shifts);

  const isOn = (shift, email) =>
    staff.get(shift.id).some((e) => e.email === email);

  // by email, not id, because interests only carry the email
  const busyElsewhere = (shift, email) =>
    shifts.some(
      (other) =>
        other.id !== shift.id && overlaps(other, shift) && isOn(other, email),
    );

  const freePlaces = (shift) =>
    Math.max(0, shift.capacity - staff.get(shift.id).length);

  const eligibleFor = (shift) =>
    (shift.interests || []).filter(
      (i) =>
        isEligible(i.level) &&
        people.has(i.email) &&
        !isOn(shift, i.email) &&
        !busyElsewhere(shift, i.email),
    );

  const byHours = (a, b) => (hours[a.email] || 0) - (hours[b.email] || 0);
  const rank = hours
    ? (a, b) => byPreference(a, b) || byHours(a, b)
    : byPreference;

  let assigned = 0;
  const fill = (shift) => {
    const picks = eligibleFor(shift).sort(rank).slice(0, freePlaces(shift));
    picks.forEach(({ email }) => {
      staff.get(shift.id).push(people.get(email));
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
      let pick = null;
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
      pending.splice(pending.indexOf(pick), 1);
      fill(pick);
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
