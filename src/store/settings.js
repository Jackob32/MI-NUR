import { createStore } from './createStore.js';

// Key prefix predates the stores; changing it would drop saved settings.
export const managerSettings = createStore({
  key: 'shifts_settings_v1_manager_global',
  initial: {
    interestMode: false,
    employeeShowCapacity: true,
    employeeShowAssignees: true,
    employeeShowOnlyAvailable: false,
  },
});

export const notificationSettings = createStore({
  key: 'shifts_settings_v1_employee_notifications',
  initial: {
    notifshift: true,
    notif: true,
    notifmail: true,
    notifcancelshift: true,
  },
});
