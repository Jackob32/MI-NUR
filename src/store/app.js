import { events, users as seedUsers } from '../seed.js';
import { migrateV2Storage } from './migrate.js';
import { createShiftsStore } from './shifts.js';
import { createUsersStore } from './users.js';

migrateV2Storage({ seedUsers });

export const shifts = createShiftsStore({ seed: events });
export const users = createUsersStore({ seed: seedUsers });
