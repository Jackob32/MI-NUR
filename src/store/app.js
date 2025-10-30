import { events, users as seedUsers } from '../data.jsx';
import { createShiftsStore } from './shifts.js';
import { createUsersStore } from './users.js';

export const shifts = createShiftsStore({ seed: events });
export const users = createUsersStore({ seed: seedUsers });
