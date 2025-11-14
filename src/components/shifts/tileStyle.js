import { fillState, staffOf } from '../../domain/shift.js';
import { levelById } from '../../domain/interest.js';
import { COLORS, STATUS, mix } from '../../constants/colors.js';

// no `border` shorthand: it would clash with borderLeft when a tile turns light
const solid = (backgroundColor) => ({
  style: { backgroundColor, color: COLORS.onColor, borderRadius: '6px' },
});

export function shiftTileStyle(shift, viewer, users) {
  if (viewer === 'manager') {
    return solid(shift.color || STATUS[fillState(shift, users)]);
  }

  // Solid tiles are facts (assigned / open / full); a light tile with a
  // coloured edge is only my expressed interest, so "Chci" can never be
  // mistaken for being on the shift. Manager colours don't apply.
  if (shift._mine) return solid(STATUS.mine);
  if (shift._myLevel) {
    const color = levelById(shift._myLevel)?.color || COLORS.slate;
    return {
      className: 'shift-tentative',
      style: {
        backgroundColor: mix(color, COLORS.surface, 0.85),
        color: mix(color, COLORS.ink1, 0.35),
        borderRadius: '6px',
        borderLeft: `4px solid ${color}`,
      },
    };
  }
  const booked = staffOf(shift, users).length >= shift.capacity;
  return solid(booked ? STATUS.booked : STATUS.open);
}
