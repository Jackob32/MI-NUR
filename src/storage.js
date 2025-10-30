/* ─── localStorage persistence helpers ──────────────────────────────────────── */
import { SHIFTS_KEY as EVENTS_KEY } from './store/shifts.js';
import { USERS_KEY } from './store/users.js';

export function saveEvents(events) {
    try { localStorage.setItem(EVENTS_KEY, JSON.stringify(events)); } catch (e) { /* ignore */ }
}

export function loadEvents(fallback) {
    try {
        const raw = localStorage.getItem(EVENTS_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return parsed.map(e => ({ ...e, start: new Date(e.start), end: new Date(e.end) }));
    } catch (e) { return fallback; }
}

export function saveUsers(users) {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch (e) { /* ignore */ }
}

export function loadUsers(fallback) {
    try {
        const raw = localStorage.getItem(USERS_KEY);
        if (!raw) return fallback;
        return JSON.parse(raw);
    } catch (e) { return fallback; }
}
