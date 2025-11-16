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
 * @property {string} email
 * @property {string} [phone]
 * @property {'manager' | 'employee'} role
 * @property {number} weeklyHours contracted, not scheduled
 */

/**
 * @typedef {object} Interest
 * @property {number} userId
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
 * @property {number[]} staffIds
 * @property {Interest[]} interests
 * @property {string | null} [color]
 * @property {boolean} [allDay]
 */

export {};
