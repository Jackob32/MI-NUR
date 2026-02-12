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

// Demo sign-in: every stored user can log in; Jan is the built-in manager
const sameEmail = (a, b) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

function findUser(email) {
  if (sameEmail(email, ManagerData.login.email)) {
    return { ...ManagerData.login, role: 'manager' };
  }
  return users.get().find((u) => sameEmail(u.email, email)) || null;
}

// Jan has no id, so his address always counts as taken
const emailTaken = (email, ownerId) => {
  const owner = findUser(email);
  return !!owner && owner.id !== ownerId;
};

const homeFor = (user) => (user.role === 'manager' ? '/manager' : '/employee');

// null when nobody of this role is signed in; the role shells then go to login
function currentUser(role) {
  const user = findUser(getSessionEmail());
  return user && (user.role === 'manager') === (role === 'manager')
    ? user
    : null;
}

const employeeUsers = () => users.get().filter((u) => u.role !== 'manager');

export {
  ManagerData,
  EmployeeData,
  findUser,
  emailTaken,
  homeFor,
  currentUser,
  employeeUsers,
};
