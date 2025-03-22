/* ── Design tokens ────────────────────────────────────────────────────────────
   Single source of truth for colours. theme.jsx builds the MUI theme from
   these; components import them instead of hardcoding hex values.
─────────────────────────────────────────────────────────────────────────── */

export const COLORS = {
  /* Brand / primary actions */
  blue: '#1A73E8',
  blueDk: '#1557B0',
  blueLt: '#4285F4',

  /* Status */
  green: '#059669',
  greenDk: '#047857',
  greenLt: '#34D399',
  red: '#DC2626',
  redDk: '#B91C1C',
  amber: '#D97706',
  violet: '#7C3AED',

  /* Surfaces */
  bg: '#F1F5F9',
  surface: '#FFFFFF',
  subtle: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  /* Text hierarchy */
  ink1: '#0F172A',
  ink2: '#475569',
  ink3: '#64748B',
  slate: '#94A3B8',
  navy: '#0F172A',
};

/* Shift fill state — the same colours in tiles, filters and stats. */
export const STATUS = {
  empty: COLORS.red,
  partial: COLORS.amber,
  full: COLORS.green,
  // over capacity needs attention like an empty shift
  over: COLORS.red,
  /* Employee view */
  mine: COLORS.green,
  open: COLORS.ink3,
  booked: COLORS.red,
};

/** Blend two #rrggbb colours: t = 0 gives `a`, t = 1 gives `b`. */
export function mix(a, b, t) {
  const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) =>
    Math.round(channel(a, i) * (1 - t) + channel(b, i) * t)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${out.join('')}`;
}
