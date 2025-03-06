# MI-NUR — Shift Scheduler UX Demo

**Live demo:** https://jackob32.github.io/MI-NUR/

![Manager view: weekly shift calendar with fill-state colours, stats and bulk actions](docs/manager.png)

> ⚠️ **This is a frontend-only demo.** There is no backend, server or database. All data lives in your browser's `localStorage`. Clear site data to reset it. Login is simulated with demo email addresses (see [Demo credentials](#demo-credentials)). The app was built to explore and validate UX concepts, not for production use.

---

## Overview

The project was originally created in **2018** as part of a university UX study and has since been refreshed with modern tooling, a unified visual system and bug fixes, while preserving the original design intent. The UI is in Czech.

It models a real-world shift scheduling system:

- **Managers** create, edit, duplicate, lock and delete shifts on a drag-and-drop calendar, and auto-assign staff
- **Employees** browse shifts and sign up or withdraw, or express interest on a 5-level scale

---

## Features

> 📖 **[How it works](docs/HOW-IT-WORKS.md)**: shift management, the three ways employees get assigned, what is and isn't enforced.

### Manager view

- 📅 Drag-and-drop calendar: day / week / month / agenda; Czech locale, weeks start on Monday
- ➕ Create shifts by clicking a time slot (or press <kbd>N</kbd>), optionally repeating weekly
- ✏️ Edit title, time, capacity, note, colour and lock state
- 🔁 Duplicate a shift, copy it to next week, or copy the whole current week
- 🔒 Lock or unlock every shift in the visible range (warns about understaffed shifts)
- 👥 Add and remove employees per shift, with double-booking warnings and undo
- 🤖 **Auto-assign** from expressed interest: MRV, Greedy or Even distribution
- 🔍 Filter by fill state and by employee
- 📤 Export shifts to CSV
- 👤 User management: create, edit and delete employees; weekly contracted vs. scheduled hours
- ⚙️ Settings: interest mode and what employees can see

### Employee view

- 📅 Calendar of own, open and fully booked shifts, plus live workload stats
- ✅ Sign up for or withdraw from a shift with one click
- 🗂️ **5-level interest system** when the manager enables interest mode
- ⚙️ Notification preferences and profile

### 5-level interest system

When interest mode is on, employees express availability instead of signing up directly:

| Level            | Symbol | Meaning                  | Auto-assign eligible |
| ---------------- | ------ | ------------------------ | -------------------- |
| Chci tuto směnu  | ★      | Wants this shift         | ✓                    |
| Mohu vzít        | ↑      | Can take it if needed    | ✓                    |
| Jsem k dispozici | ◎      | Available if no one else | ✓                    |
| Raději ne        | ↓      | Prefers not to           | ✗                    |
| Nemohu           | ✗      | Cannot take it           | ✗                    |

Calendar tiles show live interest counts (e.g. ★2 ↑1 ◎3) and an amber dot when someone who wants or can take a shift isn't assigned yet.

### Auto-assign algorithms

**MRV – Minimum Remaining Values** _(recommended, toolbar)_
Fills the hardest-to-fill shifts first. For every pending shift it computes `slack = eligible_count − slots_needed` and processes the lowest-slack shift at each step, so easy shifts can't take employees that critical shifts depend on. Within a priority tier it prefers employees with fewer scheduled hours.

**Greedy**
Fills shifts in chronological order by priority: want → can → available.

**Rovnoměrné rozdělení (Even distribution)**
Like Greedy, but ties go to the employee with the fewest scheduled hours.

Greedy and Even are also available per shift, from the interests panel in the shift editor.

### Colour legend

| Colour   | Manager view                    | Employee view                  |
| -------- | ------------------------------- | ------------------------------ |
| 🔴 Red   | No one assigned (or overbooked) | Fully booked, no capacity left |
| 🟠 Amber | Partially filled                | —                              |
| 🟢 Green | Fully staffed                   | You are signed up              |
| ⬜ Slate | —                               | Open, capacity remaining       |

Assigned shifts are always solid green with ✓. In interest mode, a shift you only expressed interest in is a light tile with a coloured edge in your level's colour. Custom shift colours apply only in the manager view.

---

## Tech stack

| Technology                                                            | Version | Purpose                    |
| --------------------------------------------------------------------- | ------- | -------------------------- |
| [React](https://reactjs.org/)                                         | 17      | UI framework               |
| [Material-UI](https://v3.material-ui.com/)                            | v3      | Component library, theming |
| [React Big Calendar](https://jquense.github.io/react-big-calendar/)   | 0.20    | Interactive calendar       |
| [React Router](https://v5.reactrouter.com/)                           | v4      | Hash-based routing         |
| [Moment.js](https://momentjs.com/)                                    | 2.31    | Dates, Czech locale        |
| [immutability-helper](https://github.com/kolodny/immutability-helper) | 3       | Immutable state updates    |
| [react-select](https://react-select.com/)                             | v2      | Employee pickers           |
| [Vite](https://vitejs.dev/)                                           | 7       | Build tool and dev server  |

The UI libraries are deliberately kept at their 2018-era major versions to preserve the original prototype. React 17 prints a few deprecation warnings from react-router 4 and react-big-calendar in the dev console. `pnpm audit` reports no known vulnerabilities.

---

## Getting started

Requires **Node.js ≥ 20.19** and **pnpm** (the version is pinned in `package.json` via `packageManager`; `corepack enable` picks it up).

```bash
git clone https://github.com/Jackob32/MI-NUR.git
cd MI-NUR
pnpm install
pnpm dev        # http://localhost:5173/MI-NUR/
```

```bash
pnpm test       # unit tests (node:test)
pnpm build      # production build to dist/
pnpm preview    # serve dist/ locally
```

### Deployment

Every push to `master` runs `.github/workflows/deploy.yml`: `pnpm install --frozen-lockfile`, `pnpm build`, then publishes `dist/` to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**.

---

## Demo credentials

No password is checked. On the login screen:

- **Vedoucí**: sign in as the manager, Jan Král (`jan.kral@gmail.com`)
- **Zaměstnanec**: sign in as the employee Pepa Novák (`pepa.novak@gmail.com`)
- **…nebo jako kterýkoli zaměstnanec**: any of the 10 seeded employees
- or type any stored user's email, including users you create in **Správa uživatelů**

In the employee view, the ⇄ button in the header switches between employees without logging out. All users share the same browser storage, so a sign-up made as Lucie is immediately visible to the manager.

---

## Project structure

```
src/
├── constants/            # Design tokens (colors.js) and calendar/interest constants
├── utils/                # Pure helpers: dates, CSV export, workload maths, shift-list ops
├── components/
│   ├── autocomplete/     # Searchable employee picker (react-select)
│   ├── calendar/         # Calendar wrapper, toolbar, event tile, all shift dialogs
│   ├── common/           # StatCard
│   ├── navigation/       # Top app bar with route-aware tabs
│   ├── settings/         # Manager and employee settings page
│   └── usertable/        # Paginated employee table with hours bar
├── views/
│   ├── manager/          # Manager shell, calendar home, user management
│   └── employee/         # Employee shell, calendar home, notification settings
├── pages/login.jsx       # Login page
├── data.jsx              # Demo data: 10 users and shifts placed relative to today
├── storage.js            # localStorage helpers (events, users, settings)
├── session.js            # Signed-in demo user
├── locale.js             # Czech moment locale
├── styles.jsx            # Shared JSS styles
└── theme.jsx             # Material-UI theme built from constants/colors.js
test/                     # node:test unit tests
```

---

## Course context

This project was developed for the **MI-NUR** course (_Návrh uživatelského rozhraní_, User Interface Design) at [ČVUT FIT](https://fit.cvut.cz/). The course deliverables were:

1. **User requirements analysis**: identifying stakeholder needs through interviews and use-case modelling
2. **UX prototyping**: designing and iterating interaction flows for the manager and employee roles
3. **Functional demo**: a React prototype close enough to a real product to validate with test users

---

## License

MIT

---

_Originally created 2018 · Refreshed 2024–2026_
