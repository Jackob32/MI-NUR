/**
 * @typedef {'want' | 'can' | 'available' | 'prefer_not' | 'cannot'} Level
 */

/**
 * @typedef {object} InterestLevel
 * @property {Level} id
 * @property {string} label
 * @property {string} symbol
 * @property {string} color
 * @property {number | null} rank
 */

/**
 * @typedef {object} User
 * @property {number} id
 * @property {string} firstname
 * @property {string} lastname
 * @property {number} worktime contracted hours per week
 * @property {string} email
 * @property {string} [phone]
 * @property {'manager' | 'employee'} type
 */

/**
 * Interests carry a copy of the person's name, not their id.
 * @typedef {object} Interest
 * @property {string} email
 * @property {string} firstname
 * @property {string} lastname
 * @property {Level} level
 */

/**
 * @typedef {object} Shift
 * @property {number} id
 * @property {string} title
 * @property {Date} start
 * @property {Date} end
 * @property {number} capacity
 * @property {string} note
 * @property {boolean} locked
 * @property {User[]} employees
 * @property {Interest[]} [interests]
 * @property {string | null} [color]
 */

export {};
