/* ── Calendar-specific constants ─────────────────────────────────────────── */

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const SHIFT_COLORS = [
    '#4338CA', '#059669', '#DC2626', '#D97706',
    '#0EA5E9', '#7C3AED', '#EC4899', '#64748B',
];

export const STORAGE_SETTINGS_KEY    = 'manager_global';
export const DEFAULT_MANAGER_SETTINGS = {
    interestMode:              false,
    algorithm:                 'greedy',
    /* What employees are allowed to see */
    employeeShowCapacity:      true,   // show X/Y filled slots on tile and in detail
    employeeShowAssignees:     true,   // show list of who is assigned in shift detail
    employeeShowOnlyAvailable: false,  // hide shifts that are already full
};
