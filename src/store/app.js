import { shifts as seedShifts, users as seedUsers } from '../seed.js';
import { migrateV2Storage } from './migrate.js';
import { createShiftsStore } from './shifts.js';
import { createUsersStore } from './users.js';

migrateV2Storage({ seedUsers });

export const shifts = createShiftsStore({ seed: seedShifts });
export const users = createUsersStore({ seed: seedUsers });
