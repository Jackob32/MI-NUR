import React from 'react';
import { users } from './store/app.js';
import { getSessionEmail } from './session';

const ManagerData = {
  tabs: [
    { value: 0, label: 'Přehled', to: '/manager' },
    { value: 1, label: 'Nastavení', to: '/manager/settings' },
    { value: 2, label: 'Správa uživatelů', to: '/manager/usermanager' },
  ],
  login: { firstname: 'Jan', lastname: 'Král', email: 'jan.kral@gmail.com' },
  logout: '/login',
  switch: '/employee',
};

const EmployeeData = {
  tabs: [
    { value: 0, label: 'Přehled', to: '/employee' },
    { value: 1, label: 'Nastavení', to: '/employee/settings' },
  ],
  login: {
    firstname: 'Pepa',
    lastname: 'Novák',
    email: 'pepa.novak@gmail.com',
  },
  logout: '/login',
  switch: '/manager',
};

/* ── Demo sign-in: every stored user can log in; Jan is the built-in manager ── */
const sameEmail = (a, b) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** The user record for an email, or null. Jan (manager) is not in the user list. */
function findUser(email) {
  if (sameEmail(email, ManagerData.login.email)) {
    return { ...ManagerData.login, type: 'manager' };
  }
  return users.get().find((u) => sameEmail(u.email, email)) || null;
}

/** Route a signed-in user lands on. */
const homeFor = (user) => (user.type === 'manager' ? '/manager' : '/employee');

/** Signed-in user of the given role, falling back to the demo default. */
function currentUser(role) {
  const user = findUser(getSessionEmail());
  if (user && (user.type === 'manager') === (role === 'manager')) return user;
  return role === 'manager' ? ManagerData.login : EmployeeData.login;
}

/** Employees a tester can switch between. */
const employeeUsers = () => users.get().filter((u) => u.type !== 'manager');

export {
  ManagerData,
  EmployeeData,
  findUser,
  homeFor,
  currentUser,
  employeeUsers,
};
