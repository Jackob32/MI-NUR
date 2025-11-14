/** @import { Interest, InterestLevel } from './types.js' */

// rank null = never auto-assigned; the order here is the order shown in the UI
export const INTEREST_LEVELS = Object.freeze(
  /** @satisfies {InterestLevel[]} */ ([
    {
      id: 'want',
      label: 'Chci tuto směnu',
      symbol: '★',
      color: '#059669',
      rank: 1,
    },
    {
      id: 'can',
      label: 'Mohu vzít',
      symbol: '↑',
      color: '#0284C7',
      rank: 2,
    },
    {
      id: 'available',
      label: 'Jsem k dispozici',
      symbol: '◎',
      color: '#6B7280',
      rank: 3,
    },
    {
      id: 'prefer_not',
      label: 'Raději ne',
      symbol: '↓',
      color: '#D97706',
      rank: null,
    },
    {
      id: 'cannot',
      label: 'Nemohu',
      symbol: '✗',
      color: '#DC2626',
      rank: null,
    },
  ]).map((l) => Object.freeze(l)),
);

/** @param {string} id */
export const levelById = (id) => INTEREST_LEVELS.find((l) => l.id === id);

/** @param {string} id */
export const isEligible = (id) => levelById(id)?.rank != null;

/** @param {string} id */
const rankOf = (id) => levelById(id)?.rank ?? Infinity;

/**
 * @param {Pick<Interest, 'level'>} a
 * @param {Pick<Interest, 'level'>} b
 */
export const byPreference = (a, b) => {
  const ra = rankOf(a.level);
  const rb = rankOf(b.level);
  return ra === rb ? 0 : ra < rb ? -1 : 1;
};
